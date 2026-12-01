#!/usr/bin/env node
// Sobre los mensajes reales: cuántas references se pegan con el selector de una versión de la app
// (--base, por defecto HEAD) y con el árbol de trabajo. Detecta references que nunca se pegan o que
// se pegan de más (ruido). Las skills son las de C:\abix-skills (árbol de trabajo).
//
// Uso: node evals/measure-references.mjs [--base <commit de la app>]
import { loadSelector, loadSkills, loadSessions, metaOf, pastedReferences } from './lib-selection.mjs';

const i = process.argv.indexOf('--base');
const base = i > 0 ? process.argv[i + 1] : 'HEAD';
const OLD = await loadSelector(base);
const NEW = await loadSelector();
const skills = loadSkills();
const meta = metaOf(skills);
const prompts = loadSessions().flat();
const stats = { [base]: { n: 0, kb: 0, any: 0 }, actual: { n: 0, kb: 0, any: 0 } };
const added = new Map();
for (const p of prompts) {
  const sel = NEW.selectRelevantSkills(p, undefined, [...skills.keys()], meta);
  const a = pastedReferences(OLD, skills, sel, p), b = pastedReferences(NEW, skills, sel, p);
  for (const [k, r] of [[base, a], ['actual', b]]) { stats[k].n += r.pasted.length; stats[k].kb += r.size / 1024; if (r.pasted.length) stats[k].any++; }
  for (const r of b.pasted) if (!a.pasted.some(x => x.ref === r.ref)) added.set(r.ref, (added.get(r.ref) || 0) + 1);
}
const N = prompts.length;
console.log(`Mensajes reales: ${N} (selección de skills del árbol de trabajo en los dos casos)`);
for (const [k, s] of Object.entries(stats)) console.log(`${k.padEnd(8)} ${(s.n / N).toFixed(2)} refs/mensaje · ${(s.kb / N).toFixed(1)} KB/mensaje · con alguna ref: ${(100 * s.any / N).toFixed(0)}%`);
console.log('References que más se agregan:');
for (const [r, c] of [...added].sort((x, y) => y[1] - x[1]).slice(0, 15)) console.log(`  ${String(c).padStart(4)}  ${r}`);
