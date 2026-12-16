#!/usr/bin/env node
// ¿Se cargan las skills cuando hacen falta? Sobre sesiones reales del chat (con la respuesta del modelo):
// - "hizo falta" = en ese turno el modelo ESCRIBIÓ un archivo del tipo (Write/Edit en activities):
//     sap-abap     → .abap        sap-abap-cds → .asddls/.asddlxs/.asbdef/.srvdsrv
// - "estaba"     = la skill se eligió en ese turno o en uno anterior de la sesión (Claude --resume la
//                  conserva; Codex recibe en cada turno las de ese turno).
// Variantes del selector:
//   v1.0.24      → app publicada: lookup de lectura (baseSkillsOnly del clasificador) → sin skills
//   solo mensaje → solo el texto del usuario, sin baseSkillsOnly
//   +respuesta   → mensaje + respuesta anterior del modelo (recortada) — descartada por ruido
//   actual       → app del árbol de trabajo: mensaje + skillsFromTouchedFiles (archivos que el modelo
//                  leyó/escribió en el turno anterior)
// Ruido de +respuesta: skills que agrega vs "solo mensaje" (y, para sap-abap/CDS, en sesiones donde ese
// tipo nunca se escribió). No simula el clasificador más allá de baseSkillsOnly ni los comandos.
//
// Uso: node evals/measure-context-skills.mjs [--recorte 3000] [--desde 2026-12-01]
import fs from 'fs';
import os from 'os';
import path from 'path';
import { execSync } from 'child_process';
import { pathToFileURL } from 'url';
import { loadSelector, loadSkills, metaOf, SESSIONS, APP } from './lib-selection.mjs';

const arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : undefined; };
const CUT = Number(arg('--recorte') || 3000);
const desde = arg('--desde');
const SEL = await loadSelector();
const skills = loadSkills();
const meta = metaOf(skills);
const avail = [...skills.keys()];

// Clasificador de v1.0.24 (app 2788606), que todavía devolvía baseSkillsOnly
const esb = await import(pathToFileURL(`${APP}/node_modules/esbuild/lib/main.js`).href);
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'abix-int-'));
fs.writeFileSync(`${tmpDir}/int124.ts`, execSync('git show 2788606:src/utils/intentClassifier.ts', { cwd: APP }).toString());
(esb.default || esb).buildSync({ entryPoints: [`${tmpDir}/int124.ts`], bundle: true, format: 'esm', platform: 'node', outfile: `${tmpDir}/int124.mjs`, logLevel: 'error' });
const INT124 = await import(pathToFileURL(`${tmpDir}/int124.mjs`).href);
const bso = u => !!INT124.classifyIntent(u).baseSkillsOnly;

const modules = {};
try {
  const w = JSON.parse(fs.readFileSync(path.join(SESSIONS, '..', 'workspace.json'), 'utf8'));
  for (const x of (w.workspaces || w)) modules[x.name] = x.module;
} catch {}

const WRITES = {
  'sap-abap': /\.abap$/i,
  'sap-abap-cds': /\.(asddls|asddlxs|asbdef|srvdsrv)$/i,
};
const wrote = (m, re) => (m.activities || []).some(a => a.type === 'file_write' && re.test(a.file || ''));
const touchedFiles = m => (m?.activities || []).filter(a => a.type === 'file_read' || a.type === 'file_write').map(a => a.file || a.file_path);
const touchedSkills = m => SEL.skillsFromTouchedFiles
  ? SEL.skillsFromTouchedFiles(touchedFiles(m), avail)
  : Object.entries(WRITES).filter(([, re]) => touchedFiles(m).some(f => f && re.test(f))).map(([s]) => s);

const pick = (text, ws) => SEL.selectRelevantSkills(text, modules[ws], avail, meta);
const VARIANTS = {
  'v1.0.24': t => bso(t.u) ? [] : pick(t.u, t.ws),
  'solo mensaje': t => pick(t.u, t.ws),
  '+respuesta': t => pick(`${t.u}\n${(t.prevA?.content || '').slice(0, CUT)}`, t.ws),
  actual: t => [...pick(t.u, t.ws), ...touchedSkills(t.prevA)],
};
const stats = {};
for (const v of Object.keys(VARIANTS)) stats[v] = { need: {}, hit: {}, extra: {}, extraUseless: {} };
const examples = [];

for (const f of fs.readdirSync(SESSIONS)) {
  if (f === 'index.json' || !f.endsWith('.json')) continue;
  let msgs; try { msgs = JSON.parse(fs.readFileSync(path.join(SESSIONS, f), 'utf8')); } catch { continue; }
  if (!Array.isArray(msgs)) continue;
  msgs = msgs.filter(m => m && typeof m.content === 'string');
  if (desde && !(msgs[0]?.timestamp >= desde)) continue;
  const turns = [];
  for (let i = 0; i < msgs.length; i++) {
    if (msgs[i].role !== 'user') continue;
    const prevA = [...msgs.slice(0, i)].reverse().find(m => m.role === 'assistant');
    const reply = msgs.slice(i + 1).find(m => m.role === 'assistant');
    turns.push({ u: msgs[i].content, prevA, reply, ws: msgs[i].workspace });
  }
  if (!turns.length) continue;
  const sessionWrites = Object.fromEntries(Object.entries(WRITES).map(([s, re]) => [s, msgs.some(m => m.role === 'assistant' && wrote(m, re))]));
  const loadedBy = {};
  for (const [v, fn] of Object.entries(VARIANTS)) {
    const loaded = new Set();
    loadedBy[v] = turns.map(t => { for (const s of fn(t)) loaded.add(s); return new Set(loaded); });
  }
  turns.forEach((t, k) => {
    for (const [s, re] of Object.entries(WRITES)) {
      if (!t.reply || !wrote(t.reply, re)) continue;
      for (const v of Object.keys(VARIANTS)) {
        stats[v].need[s] = (stats[v].need[s] || 0) + 1;
        if (loadedBy[v][k].has(s)) stats[v].hit[s] = (stats[v].hit[s] || 0) + 1;
      }
      if (!loadedBy['v1.0.24'][k].has(s) && examples.length < 14) {
        examples.push(`${s} faltó · "${t.u.slice(0, 80).replace(/\s+/g, ' ')}"${loadedBy.actual[k].has(s) ? '  (actual la carga)' : ''}`);
      }
    }
  });
  const base = loadedBy['solo mensaje'].at(-1);
  for (const s of loadedBy['+respuesta'].at(-1)) {
    if (base.has(s)) continue;
    const st = stats['+respuesta'];
    st.extra[s] = (st.extra[s] || 0) + 1;
    if (s in WRITES && !sessionWrites[s]) st.extraUseless[s] = (st.extraUseless[s] || 0) + 1;
  }
}

console.log(`Turnos en que el modelo escribió el tipo de archivo, y si la skill estaba cargada (recorte respuesta ${CUT}):`);
for (const s of Object.keys(WRITES)) {
  console.log(`  ${s.padEnd(13)} ${Object.keys(VARIANTS).map(v => `${v} ${stats[v].hit[s] || 0}/${stats[v].need[s] || 0}`).join(' · ')}`);
}
console.log('\nSesiones donde +respuesta agrega una skill que "solo mensaje" no carga:');
for (const [s, c] of Object.entries(stats['+respuesta'].extra).sort((a, b) => b[1] - a[1]).slice(0, 12)) {
  console.log(`  ${String(c).padStart(4)}  ${s}${s in WRITES ? `  (en ${stats['+respuesta'].extraUseless[s] || 0} nunca se escribió ese tipo)` : ''}`);
}
console.log('\nEjemplos de turnos con escritura sin la skill en v1.0.24:');
for (const x of examples) console.log('  ' + x);
