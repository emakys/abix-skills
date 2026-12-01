#!/usr/bin/env node
// Sobre los mensajes reales del chat: cuántas veces se elige cada skill de las categorías pedidas, con
// qué otras se elige junto y qué palabras la disparan. Sirve para encontrar selección con ruido (p. ej.
// sap-api-style entraba por "xml"). Usa el selector real de ABIX (árbol de trabajo de la app).
//
// Uso: node evals/measure-selection.mjs tooling ui      (categorías a reportar; se cargan todas)
import { loadSelector, loadSkills, loadSessions, metaOf, CATEGORIES } from './lib-selection.mjs';

const target = process.argv.slice(2).filter(a => !a.startsWith('--'));
if (!target.length) { console.error(`Uso: node evals/measure-selection.mjs <${CATEGORIES.join('|')}> …`); process.exit(2); }
const SEL = await loadSelector();
const skills = loadSkills();
const meta = metaOf(skills);
const prompts = loadSessions().flat();
const count = new Map(), pair = new Map(), why = new Map();
for (const p of prompts) {
  const sel = SEL.selectRelevantSkills(p, undefined, [...skills.keys()], meta).filter(s => target.includes(skills.get(s)?.cat));
  for (const s of sel) {
    count.set(s, (count.get(s) || 0) + 1);
    for (const k of skills.get(s).kw.filter(k => (SEL.matchesSkillKeyword || SEL.matchesKeyword)(p, k)).slice(0, 3)) why.set(`${s}::${k}`, (why.get(`${s}::${k}`) || 0) + 1);
  }
  for (let i = 0; i < sel.length; i++) for (let j = i + 1; j < sel.length; j++) {
    const k = [sel[i], sel[j]].sort().join(' + '); pair.set(k, (pair.get(k) || 0) + 1);
  }
}
console.log(`Mensajes reales: ${prompts.length}\nSelección (veces):`);
for (const [s, c] of [...count].sort((a, b) => b[1] - a[1])) console.log(`  ${String(c).padStart(4)}  ${s}`);
console.log('Coselección:');
for (const [k, c] of [...pair].sort((a, b) => b[1] - a[1]).slice(0, 8)) console.log(`  ${String(c).padStart(4)}  ${k}`);
console.log('Palabras de plugin.json que la disparan (las de SKILL_TRIGGERS de la app no se listan):');
const top = new Map();
for (const [k, c] of why) { const [s, w] = k.split('::'); if (!top.has(s)) top.set(s, []); top.get(s).push([w, c]); }
for (const [s, arr] of top) console.log(`  ${s}: ${arr.sort((a, b) => b[1] - a[1]).slice(0, 6).map(([w, c]) => `"${w}" ${c}`).join(', ')}`);
