#!/usr/bin/env node
// Recalifica una corrida guardada con los checks ACTUALES de cases.json, sin volver a llamar al
// modelo (útil al corregir un check). Uso: node evals/regrade.mjs results/<fecha>
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const dir = path.resolve(HERE, process.argv[2] || '');
const { results, variants } = JSON.parse(fs.readFileSync(path.join(dir, 'results.json'), 'utf8'));
const cases = JSON.parse(fs.readFileSync(path.join(HERE, 'cases.json'), 'utf8')).cases;

const codeOf = t => [...t.matchAll(/```[^\n]*\n([\s\S]*?)```/g)].map(m => m[1]).join('\n');
const grade = (x, checks) => checks.map(c => {
  if (c.must) return new RegExp(c.must, 'i').test(x.text);
  if (c.mustNot) return !new RegExp(c.mustNot, 'i').test(x.text);
  if (c.codeMust) { const k = codeOf(x.text); return k.length > 0 && new RegExp(c.codeMust, 'i').test(k); }
  if (c.codeMustNot) { const k = codeOf(x.text); return k.length > 0 && !new RegExp(c.codeMustNot, 'i').test(k); }
  if (c.skillsNot) return !(x.skills || []).some(s => c.skillsNot.includes(s));
  if (c.skillsMust) return c.skillsMust.every(s => (x.skills || []).includes(s));
  if (c.maxCodeLine) { const k = codeOf(x.text); return k.length > 0 && Math.max(...k.split('\n').map(l => l.length)) <= c.maxCodeLine; }
  return false;
});

const agg = new Map();
for (const x of results) {
  const c = cases.find(y => y.id === x.id); if (!c || x.error) continue;
  const g = grade(x, c.checks); const key = `${x.id}|${x.variant}`;
  agg.set(key, [...(agg.get(key) || []), g.filter(Boolean).length / g.length]);
}
const ids = [...new Set(results.map(x => x.id))];
const vs = variants || [...new Set(results.map(x => x.variant))];
const avg = a => a && a.length ? Math.round(a.reduce((p, q) => p + q, 0) / a.length * 100) + '%' : '—';
console.log('| Caso | ' + vs.join(' | ') + ' |\n|---|' + vs.map(() => '---').join('|') + '|');
for (const id of ids) console.log(`| ${id} | ${vs.map(v => avg(agg.get(`${id}|${v}`))).join(' | ')} |`);
console.log(`| **Promedio** | ${vs.map(v => avg([...agg].filter(([k]) => k.endsWith('|' + v)).flatMap(([, a]) => a))).join(' | ')} |`);
