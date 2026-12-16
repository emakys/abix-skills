#!/usr/bin/env node
// ¿Elegir skills técnicas por EVIDENCIA de trabajo (no solo por palabras del mensaje) mejora la cobertura
// sin meter ruido? Sobre sesiones reales del chat (mensajes + activities de la respuesta del modelo).
//
// "Hizo falta" la skill en un turno (lo que el modelo HIZO en su respuesta a ese mensaje):
//   escritura → escribió un archivo del tipo (sap-abap: .abap · sap-abap-cds: .asddls/.asddlxs/.asbdef/.srvdsrv)
//   lectura   → leyó fuente de ese tipo: Read local del archivo o tool MCP de lectura de fuente
//               (ReadClass/GetInclude/ReadProgram/ReadFunctionModule… · GetDdl/GetMetadataExtension…)
// "Estaba" = elegida en ese turno o, en Claude (--resume la conserva), en uno anterior de la sesión.
//   En Codex cuenta solo la del turno (no tiene memoria entre turnos).
//
// Señales (solo información disponible ANTES de mandar el mensaje):
//   M  mensaje           selector real de la app (selectRelevantSkills, árbol de trabajo)
//   T  archivos tocados  skillsFromTouchedFiles con los archivos del turno anterior (app actual)
//   A  tools MCP         el turno anterior leyó/escribió fuente de ese tipo por MCP
//   W  workspace         la carpeta del workspace tiene fuentes de ese tipo (⚠ foto de HOY: puede tener
//                        archivos que en ese turno todavía no existían → la cobertura de W sale optimista)
//   N  nombres           el mensaje nombra un objeto Z/Y que existe en el repo local (cualquier workspace)
//                        con fuente de ese tipo. La búsqueda en SAP de nombres que no están en el repo
//                        NO se simula (sin conexión) → N sale pesimista.
//   F  fuente de verdad  fuente-de-verdad.md / pipeline-*.md del workspace mencionan objetos del tipo
//
// Ruido: turnos en que la skill ENTRA por primera vez en la sesión (o en cada turno, en Codex) y en toda la
// sesión nunca hizo falta (ni lectura ni escritura) → tokens pagados sin uso.
//
// Uso: node evals/measure-evidence-skills.mjs [--desde 2026-10-01] [--ejemplos 12]
import fs from 'fs';
import path from 'path';
import { loadSelector, loadSkills, metaOf, SESSIONS } from './lib-selection.mjs';

const arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : undefined; };
const DESDE = arg('--desde') || '2026-10-01';
const NEJ = Number(arg('--ejemplos') || 12);
const REPO = path.resolve(SESSIONS, '..', '..');
const SRC = path.join(REPO, 'src');

const SEL = await loadSelector();
const skills = loadSkills();
const meta = metaOf(skills);
const avail = [...skills.keys()];

const modules = {};
try {
  const w = JSON.parse(fs.readFileSync(path.join(SESSIONS, '..', 'workspace.json'), 'utf8'));
  for (const x of (w.workspaces || w)) modules[x.name] = x.module;
} catch {}

// ── Tipo de trabajo por skill técnica ──
const TECH = {
  'sap-abap': {
    file: /\.abap$/i,
    mcpRead: /^(Read|Get)(Class|Program|Interface|FunctionModule|FunctionGroup|Include|ObjectSource|LocalTypes|LocalDefinitions|LocalMacros|LocalTestClass)$|^GetInclude$/,
    mcpWrite: /^(Create|Update)(Class|Program|Interface|FunctionModule|FunctionGroup|Include|LocalTypes|LocalDefinitions)$/,
    fdv: /\b[ZY](CL|IF|CX|BP)_\w+|\b(CLAS|PROG|INTF|FUGR)\b|\.clas\.abap|\.prog\.abap|m[oó]dulo de funci[oó]n|\bclase\b|\bprograma\b|\binclude\b/i,
  },
  'sap-abap-cds': {
    file: /\.(asddls|asddlxs|asbdef|srvdsrv|asdcls)$/i,
    mcpRead: /^(Read|Get)(Ddl|View|MetadataExtension|BehaviorDefinition|ServiceDefinition|ServiceBinding|AccessControl)$/,
    mcpWrite: /^(Create|Update)(Ddl|View|MetadataExtension|BehaviorDefinition|ServiceDefinition|ServiceBinding)$/,
    fdv: /\b(DDLS|DDLX|BDEF|SRVD|SRVB|DCLS)\b|\bCDS\b|metadata extension|behavior definition|\.ddls\.|\.ddlx\./i,
  },
};
const toolName = a => String(a.tool || '').replace(/^mcp__sap[-_]adt__/, '');
const fileOf = a => a.file || a.file_path || '';
const usedRead = (m, t) => (m?.activities || []).some(a =>
  (a.type === 'file_read' && t.file.test(fileOf(a))) || (a.type === 'mcp_call' && t.mcpRead.test(toolName(a))));
const usedWrite = (m, t) => (m?.activities || []).some(a =>
  (a.type === 'file_write' && t.file.test(fileOf(a))) || (a.type === 'mcp_call' && t.mcpWrite.test(toolName(a))));

// ── Inventario del repo: nombre de objeto → skills por tipo de fuente; workspace → skills ──
const nameSkills = new Map();
const wsSkills = new Map();
const fdvSkills = new Map();
const wsFiles = new Map();
for (const ws of fs.existsSync(SRC) ? fs.readdirSync(SRC) : []) {
  const dir = path.join(SRC, ws);
  if (!fs.statSync(dir).isDirectory()) continue;
  const set = new Set();
  for (const f of fs.readdirSync(dir)) {
    for (const [s, t] of Object.entries(TECH)) {
      if (!t.file.test(f)) continue;
      set.add(s);
      const name = f.split('.')[0].toUpperCase();
      if (!nameSkills.has(name)) nameSkills.set(name, new Set());
      nameSkills.get(name).add(s);
    }
  }
  wsSkills.set(ws, set);
  wsFiles.set(ws, fs.readdirSync(dir));
  const fset = new Set();
  for (const f of fs.readdirSync(dir).filter(f => /^(fuente-de-verdad|pipeline-.*)\.md$/i.test(f))) {
    const txt = fs.readFileSync(path.join(dir, f), 'utf8');
    for (const [s, t] of Object.entries(TECH)) if (t.fdv.test(txt)) fset.add(s);
  }
  fdvSkills.set(ws, fset);
}
const namedSkills = u => {
  const out = new Set();
  for (const tok of u.toUpperCase().match(/\b[ZY][A-Z0-9_]{3,}\b/g) || []) for (const s of nameSkills.get(tok) || []) out.add(s);
  return out;
};

// ── Señales y variantes ──
const S = {
  M: t => SEL.selectRelevantSkills(t.u, modules[t.ws], avail, meta).filter(s => s in TECH),
  T: t => (SEL.skillsFromTouchedFiles ? SEL.skillsFromTouchedFiles(
    (t.prevA?.activities || []).filter(a => a.type === 'file_read' || a.type === 'file_write').map(fileOf), avail) : []).filter(s => s in TECH),
  A: t => Object.entries(TECH).filter(([, x]) => usedRead(t.prevA, x) || usedWrite(t.prevA, x)).map(([s]) => s),
  W: t => [...(wsSkills.get(String(t.ws || '').toLowerCase()) || [])],
  N: t => [...namedSkills(t.u)],
  F: t => [...(fdvSkills.get(String(t.ws || '').toLowerCase()) || [])],
  // X = la función de la app (skillsFromWorkContext), con lo mismo que le pasa chatStore
  X: t => (SEL.skillsFromWorkContext ? SEL.skillsFromWorkContext({
    touchedFiles: (t.prevA?.activities || []).filter(a => a.type === 'file_read' || a.type === 'file_write').map(fileOf),
    mcpTools: (t.prevA?.activities || []).filter(a => a.type === 'mcp_call' && a.tool).map(a => a.tool),
    workspaceFiles: wsFiles.get(String(t.ws || '').toLowerCase()) || [],
  }, avail) : []).filter(s => s in TECH),
};
const VARIANTS = {
  'hoy (M)': 'M',
  'app actual (M+T)': 'MT',
  'M+T+A': 'MTA',
  'M+T+A+N': 'MTAN',
  'M+T+A+N+F': 'MTANF',
  'M+T+A+W': 'MTAW',
  'M+T+A+N+W': 'MTANW',
  'todo': 'MTANWF',
  'app (M+skillsFromWorkContext)': 'MX',
};
const pick = (t, sig) => new Set([...sig].flatMap(k => S[k](t)));

// ── Recorrido ──
const st = {};
for (const v of Object.keys(VARIANTS)) st[v] = Object.fromEntries(Object.keys(TECH).map(s => [s, { needW: 0, hitW: 0, needR: 0, hitR: 0, noise: 0, inject: 0 }]));
const missEx = [];
let nTurns = 0, nSess = 0;

for (const f of fs.readdirSync(SESSIONS)) {
  if (!/^\d+\.json$/.test(f)) continue;
  let msgs; try { msgs = JSON.parse(fs.readFileSync(path.join(SESSIONS, f), 'utf8')); } catch { continue; }
  if (!Array.isArray(msgs)) continue;
  msgs = msgs.filter(m => m && typeof m.content === 'string');
  const turns = [];
  for (let i = 0; i < msgs.length; i++) {
    if (msgs[i].role !== 'user') continue;
    const reply = msgs[i + 1]?.role === 'assistant' ? msgs[i + 1] : null;
    if (!reply) continue;
    if (String(msgs[i].timestamp || '') < DESDE && !(typeof msgs[i].timestamp === 'number' && msgs[i].timestamp >= Date.parse(DESDE))) continue;
    const prevA = [...msgs.slice(0, i)].reverse().find(m => m.role === 'assistant');
    turns.push({ u: msgs[i].content, prevA, reply, ws: msgs[i].workspace, codex: reply.provider === 'codex' });
  }
  if (!turns.length) continue;
  nSess++; nTurns += turns.length;
  const sessNeed = Object.fromEntries(Object.entries(TECH).map(([s, t]) => [s, turns.some(x => usedRead(x.reply, t) || usedWrite(x.reply, t))]));

  for (const [v, sig] of Object.entries(VARIANTS)) {
    const loaded = new Set();
    for (const t of turns) {
      const now = pick(t, sig);
      const have = t.codex ? now : new Set([...loaded, ...now]);
      for (const [s, x] of Object.entries(TECH)) {
        const newly = now.has(s) && (t.codex || !loaded.has(s));
        if (newly) { st[v][s].inject++; if (!sessNeed[s]) st[v][s].noise++; }
        const w = usedWrite(t.reply, x), r = !w && usedRead(t.reply, x);
        if (w) { st[v][s].needW++; if (have.has(s)) st[v][s].hitW++; }
        if (r) { st[v][s].needR++; if (have.has(s)) st[v][s].hitR++; }
        if (v === 'app actual (M+T)' && (w || r) && !have.has(s) && missEx.length < 400) {
          const best = pick(t, VARIANTS.todo).has(s);
          missEx.push(`${s.replace('sap-', '').padEnd(8)} ${w ? 'escr' : 'lect'} ${best ? '✓todo' : '✗todo'} [${t.ws || 'general'}] "${t.u.slice(0, 85).replace(/\s+/g, ' ')}"`);
        }
      }
      for (const s of now) loaded.add(s);
    }
  }
}

const pct = (a, b) => b ? `${String(a).padStart(3)}/${String(b).padEnd(3)} ${String(Math.round(100 * a / b)).padStart(3)}%` : '   —';
console.log(`Sesiones ${nSess}, turnos ${nTurns} (desde ${DESDE}). Claude acumula skills en la sesión; Codex solo las del turno.\n`);
for (const s of Object.keys(TECH)) {
  console.log(`── ${s} ──`);
  console.log(`  ${'variante'.padEnd(18)} ${'escritura'.padEnd(14)} ${'lectura'.padEnd(14)} ${'total'.padEnd(14)} inyecciones  sin uso en la sesión`);
  for (const v of Object.keys(VARIANTS)) {
    const x = st[v][s];
    console.log(`  ${v.padEnd(18)} ${pct(x.hitW, x.needW).padEnd(14)} ${pct(x.hitR, x.needR).padEnd(14)} ${pct(x.hitW + x.hitR, x.needW + x.needR).padEnd(14)} ${String(x.inject).padStart(6)}       ${String(x.noise).padStart(4)}`);
  }
  console.log('');
}
console.log(`Turnos que la app actual (M+T) no cubre (✓todo = la variante "todo" sí los cubre), últimos ${NEJ}:`);
for (const x of missEx.slice(-NEJ)) console.log('  ' + x);
const cov = missEx.filter(x => x.includes('✓todo')).length;
console.log(`  … ${missEx.length} en total, ${cov} cubiertos por "todo".`);
