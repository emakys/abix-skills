#!/usr/bin/env node
// Recalifica una corrida de run-ab.mjs con los checks actuales de cases-abix.json, sin volver a llamar al
// modelo (las respuestas quedan en results.json). Uso: node evals/regrade-ab.mjs [carpeta] [--cases-file f]
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const i = process.argv.indexOf('--cases-file');
const casesFile = i > 0 ? process.argv[i + 1] : 'cases-abix.json';
const dir = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2]
  : path.join(HERE, 'results', fs.readdirSync(path.join(HERE, 'results')).filter(d => d.endsWith('-ab')).sort().pop());
const R = JSON.parse(fs.readFileSync(path.join(dir, 'results.json'), 'utf8'));
const C = JSON.parse(fs.readFileSync(path.join(HERE, casesFile), 'utf8')).cases;
const codeOf = t => [...t.matchAll(/```[^\n]*\n([\s\S]*?)```/g)].map(m => m[1]).join('\n');
for (const x of R.results) {
  const cs = C.find(c => c.id === x.id); if (!cs) continue;
  x.checks = cs.checks.map(k => {
    if (k.must) return { desc: k.desc, ok: new RegExp(k.must, 'i').test(x.text) };
    if (k.mustNot) return { desc: k.desc, ok: !new RegExp(k.mustNot, 'i').test(x.text) };
    if (k.codeMust || k.codeMustNot) { const code = codeOf(x.text);
      return { desc: k.desc, ok: code.length > 0 && (k.codeMust ? new RegExp(k.codeMust, 'i').test(code) : !new RegExp(k.codeMustNot, 'i').test(code)) }; }
    if (k.skillsNot) return { desc: k.desc, ok: !x.skills.some(s => k.skillsNot.includes(s)) };
    if (k.skillsMust) return { desc: k.desc, ok: k.skillsMust.every(s => x.skills.includes(s)) };
    return { desc: k.desc, ok: false };
  });
  x.score = x.checks.filter(k => k.ok).length / x.checks.length;
}
fs.writeFileSync(path.join(dir, 'results.json'), JSON.stringify(R, null, 2));
const avg = a => a.length ? Math.round(100 * a.reduce((s, x) => s + x.score, 0) / a.length) : 0;
const ids = [...new Set(R.results.map(x => x.id))];
console.log(`Corrida: ${path.basename(dir)}\n| Caso | base | nuevo |\n|---|---|---|`);
for (const id of ids) console.log(`| ${id} | ${avg(R.results.filter(x => x.id === id && x.variant === 'base'))}% | ${avg(R.results.filter(x => x.id === id && x.variant === 'nuevo'))}% |`);
for (const g of [...new Set(R.results.map(x => x.grupo))]) console.log(`| **${g}** | **${avg(R.results.filter(x => x.grupo === g && x.variant === 'base'))}%** | **${avg(R.results.filter(x => x.grupo === g && x.variant === 'nuevo'))}%** |`);
for (const x of R.results.filter(x => x.score < 1)) console.log(`  ❌ ${x.id} [${x.variant}]: ${x.checks.filter(k => !k.ok).map(k => k.desc).join(' · ')}`);
