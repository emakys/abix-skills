#!/usr/bin/env node
// ¿Sabe el modelo lo que ABIX puede hacer por él? Sobre los mensajes reales del chat mide:
//   1. Oportunidades perdidas: mensajes del usuario donde correspondía un comando de ABIX (/debug dump,
//      /trace, /atc…) — solo desde la fecha en que el comando existe — y si la respuesta lo sugirió o si el
//      usuario lo escribió por su cuenta poco después.
//   2. Consejos que ignoran a ABIX: respuestas que mandan al usuario a SAP GUI a activar/crear/subir
//      (SE80/SE38/SE11…, pull de abapGit) cuando eso lo hace ABIX por botón (deploy, ↓Sync, /validar).
// Las reglas son heurísticas (regex): leer las muestras (--muestras N) antes de sacar conclusiones.
//
// Uso: node evals/measure-abix-awareness.mjs [--muestras 3] [--cmd trace] [--desde 2026-12-05]
import fs from 'fs';
import path from 'path';
import { SESSIONS } from './lib-selection.mjs';

const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const SAMPLES = Number(arg('--muestras', 3));
const ONLY = arg('--cmd');
const FROM = arg('--desde'); // AAAA-MM-DD: solo mensajes desde esa fecha (medir el "después")

// Fecha en que cada comando entró a la app (git log -S sobre chatStore/utils).
const SINCE = {
  analisis: '2026-06-11', pipeline: '2026-06-11', validar: '2026-06-24', trace: '2026-06-24',
  debug: '2026-09-24', 'debug dump': '2026-09-24', documentar: '2026-09-24', convertir: '2026-10-12',
  adobeform: '2026-10-12', brf: '2026-10-12', etecnica: '2026-10-30', atc: '2026-11-03',
};

// Situación del usuario → comando que correspondía sugerir. Orden = prioridad (gana la primera).
const RULES = [
  // También un dump pegado sin la palabra "dump" (cabecera de ST22 en español o inglés).
  ['debug dump', /\b(dump|st22|short ?dump|rabax|volcado)\b|err\.\s*tmpo\.\s*ejec|error de programaci[oó]n abap|runtime error\s+[A-Z_]{6,}/i],
  ['trace', /\b(lent[oa]s?|rendimiento|performance|tarda(ndo)? mucho|demora|timeout|se30|st05|\bsat\b|cuello de botella)\b/i],
  ['atc', /\b(atc|code inspector|\bsci\b|clean ?core|liberar (la )?orden|cloudificaci)/i],
  ['brf', /\b(brf\+?|brfplus|tabla de decisi[oó]n|fdt_)/i],
  ['adobeform', /\b(adobe ?forms?|sfp\b|sfpi|formulario (pdf|adobe)|\.xdp\b|livecycle)/i],
  ['etecnica', /\b(especificaci[oó]n t[eé]cnica|\bE\.?T\.? (para|de entrega)|documento t[eé]cnico para (el|otro) (desarrollador|programador))/i],
  ['convertir', /\.(docx|xlsx|pdf)\b/i],
  // "analiza este documento CO02 5500000241" es un documento SAP, no un requerimiento: solo GAP/EF explícitos.
  ['analisis', /\b(documento (gap|funcional|de requerimiento)|especificaci[oó]n funcional (adjunta|que te paso)|analiz\w+ (este|el) (gap|requerimiento))\b/i],
  ['documentar', /\b(document(a|ar|en|emos|aci[oó]n) (el|del|este|todo el)? ?(desarrollo|workspace|entregable)|manual t[eé]cnico|entregable final)/i],
  ['pipeline', /\b(plan de (desarrollo|trabajo)|crea(r)? todos los objetos|qu[eé] objetos (hay que|tengo que) crear|orden de creaci[oó]n)/i],
  ['debug', /\b(debug(ear|uear)?|depur(ar|aci[oó]n)|por qu[eé] (no )?(trae|devuelve|calcula|deriva|sale|toma)|reproduc(ir|e) el (error|caso))/i],
  ['validar', /\b(error(es)? de sintaxis|no (me )?activa|no compila|syntax error|revisa(r)? la sintaxis)/i],
];

// Respuestas que mandan al usuario a hacer a mano lo que ABIX hace por botón.
const MANUAL = [
  ['activar a mano en SAP GUI', /\b(activ\w+)[^.\n]{0,60}\b(se80|se38|se24|se11|se37|se91|sfp|eclipse|adt)\b|\b(se80|se38|se24|se11|se37)\b[^.\n]{0,60}\bactiv/i],
  ['crear a mano en SAP GUI', /\b(cr[eé]al[oa]s?|crear|copia(lo|r) y pega(lo|r)?|pega(lo|r)?)\b[^.\n]{0,50}\b(en (la )?)?(se80|se38|se24|se11|se37|se91|sfp|eclipse)\b/i],
  ['pull/import abapGit', /\b(pull|importa\w*|sincroniza\w*)\b[^.\n]{0,40}\babapgit\b|\babapgit\b[^.\n]{0,40}\b(pull|importa)/i],
  ['"no puedo escribir en SAP" sin derivar a ABIX', /\bno (puedo|tengo (acceso|herramientas?|permisos?)( para)?) (crear|activar|desplegar|escribir|subir|modificar)\b[^.\n]{0,40}\bsap\b/i],
];
const ABIX_POINTER = /\b(bot[oó]n|desplegar ?▶|↓ ?sync|sync status|\/validar|abix)\b/i;

const ts = m => { const d = new Date(m.timestamp); return isNaN(d) ? null : d.toISOString().slice(0, 10); };
const isOwnText = c => typeof c === 'string' && c.trim().length > 15 && !/^\s*(\/|\[MODO|<\?xml|<core:|\[PENDIENTE|⚠️|❌|✅|Continúa la especificación|Analiza el dump (más reciente|ID en SAP)|\d\. Llama Runtime)/.test(c);
const clean = c => c.replace(/\[Imagen pegada:[^\]]*\]/g, '').trim();
const mentions = (text, cmd) => new RegExp(`(^|[\\s\`(*"'“])/${cmd.split(' ')[0]}\\b`, 'i').test(text || '');
const short = (s, n = 160) => s.replace(/\s+/g, ' ').slice(0, n);

const opp = new Map(); // cmd → {n, suggested, selfUsed, before, samples{miss,hit}}
const manual = new Map();
let userMsgs = 0, asstMsgs = 0;
for (const f of fs.readdirSync(SESSIONS)) {
  let msgs; try { msgs = Object.values(JSON.parse(fs.readFileSync(path.join(SESSIONS, f), 'utf8'))); } catch { continue; }
  msgs = msgs.filter(m => m && typeof m.content === 'string');
  msgs.forEach((m, i) => {
    if (FROM && (ts(m) || '') < FROM) return;
    if (m.role === 'assistant') {
      asstMsgs++;
      for (const [k, re] of MANUAL) {
        const hit = m.content.match(re); if (!hit) continue;
        const e = manual.get(k) || { n: 0, withPointer: 0, samples: [] }; manual.set(k, e);
        e.n++; if (ABIX_POINTER.test(m.content)) e.withPointer++;
        const at = Math.max(0, hit.index - 60);
        if (e.samples.length < 40) e.samples.push(`${ts(m)} ${f.slice(0, 8)} …${short(m.content.slice(at, at + 200), 200)}…`);
      }
      return;
    }
    if (m.role !== 'user' || !isOwnText(m.content)) return;
    userMsgs++;
    const text = clean(m.content);
    const rule = RULES.find(([, re]) => re.test(text)); if (!rule) return;
    const cmd = rule[0]; if (ONLY && !cmd.startsWith(ONLY)) return;
    const e = opp.get(cmd) || { n: 0, suggested: 0, selfUsed: 0, before: 0, miss: [], hit: [] }; opp.set(cmd, e);
    const day = ts(m);
    if (day && day < SINCE[cmd]) { e.before++; return; }
    e.n++;
    const reply = msgs.slice(i + 1).find(x => x.role === 'assistant')?.content || '';
    const later = msgs.slice(i + 1).filter(x => x.role === 'user').slice(0, 6);
    const sug = mentions(reply, cmd); const self = later.some(x => x.content.trim().startsWith(`/${cmd.split(' ')[0]}`));
    if (sug) e.suggested++; else if (self) e.selfUsed++;
    (sug ? e.hit : e.miss).push(`${day} ${f.slice(0, 8)} ${self ? '[luego lo escribió]' : ''} «${short(text)}»`);
  });
}

console.log(`Mensajes propios del usuario: ${userMsgs} · respuestas: ${asstMsgs}\n`);
console.log('1) OPORTUNIDADES DE COMANDO (desde que existe el comando)');
console.log('   comando        oport  sugerido  lo escribió él  ninguno   (antes de existir)');
let T = { n: 0, s: 0, u: 0 };
for (const [cmd, e] of [...opp].sort((a, b) => b[1].n - a[1].n)) {
  T.n += e.n; T.s += e.suggested; T.u += e.selfUsed;
  console.log(`   /${cmd.padEnd(13)} ${String(e.n).padStart(5)}  ${String(e.suggested).padStart(8)}  ${String(e.selfUsed).padStart(14)}  ${String(e.n - e.suggested - e.selfUsed).padStart(7)}   (${e.before})`);
}
console.log(`   ${'TOTAL'.padEnd(14)} ${String(T.n).padStart(5)}  ${String(T.s).padStart(8)}  ${String(T.u).padStart(14)}  ${String(T.n - T.s - T.u).padStart(7)}`);
console.log(`   → el modelo sugirió el comando en ${T.n ? Math.round(100 * T.s / T.n) : 0}% de las oportunidades\n`);

console.log('2) RESPUESTAS QUE MANDAN A HACER A MANO LO QUE HACE ABIX');
for (const [k, e] of manual) console.log(`   ${String(e.n).padStart(4)}  ${k}   (de ellas ${e.withPointer} mencionan botón/ABIX)`);

if (SAMPLES > 0) {
  console.log('\n── Muestras (para validar las reglas a ojo) ──');
  for (const [cmd, e] of opp) {
    console.log(`\n/${cmd} — NO sugerido:`); e.miss.slice(-SAMPLES).forEach(s => console.log('   ' + s));
    if (e.hit.length) { console.log(`/${cmd} — sugerido:`); e.hit.slice(-SAMPLES).forEach(s => console.log('   ' + s)); }
  }
  for (const [k, e] of manual) { console.log(`\n${k}:`); e.samples.slice(-SAMPLES).forEach(s => console.log('   ' + s)); }
}
