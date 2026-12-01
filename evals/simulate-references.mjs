#!/usr/bin/env node
// Para pedidos de ejemplo: qué skills elige ABIX y qué references pega o deja en el índice. Al revisar
// una skill, probar pedidos en español: si una reference clave no se pega, sumar el término al glosario
// ES_EN_REF_TERMS de la app (src/services/skillSelection.ts).
//
// Uso: node evals/simulate-references.mjs "pedido 1" "pedido 2" … [--cats core,tooling]
import { loadSelector, loadSkills, metaOf, pastedReferences, CATEGORIES } from './lib-selection.mjs';

const i = process.argv.indexOf('--cats');
const cats = i > 0 ? process.argv[i + 1].split(',') : CATEGORIES;
const prompts = process.argv.slice(2).filter((a, j, all) => a !== '--cats' && all[j - 1] !== '--cats');
if (!prompts.length) { console.error('Uso: node evals/simulate-references.mjs "pedido" … [--cats core,tooling]'); process.exit(2); }
const SEL = await loadSelector();
const skills = loadSkills(undefined, cats);
for (const p of prompts) {
  const sel = SEL.selectRelevantSkills(p, undefined, [...skills.keys()], metaOf(skills));
  const r = pastedReferences(SEL, skills, sel, p);
  console.log(`\n### ${p}\nskills: ${sel.join(', ') || '—'}`);
  console.log(r.pasted.length ? r.pasted.map(x => `  pega ${x.ref} (${x.chars} car.${x.cut ? ', cortada' : ''})`).join('\n') : '  no pega ninguna reference');
  console.log(`  índice: ${r.indexed.length} entradas`);
}
