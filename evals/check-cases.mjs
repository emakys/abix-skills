#!/usr/bin/env node
// Valida cases.json: que cada regex compile y no esté dañada. Pasó en nov-2026: patrones agregados
// por la terminal perdieron las barras invertidas (\s → s, \b → carácter de control), y un check
// "no debe contener" dañado pasa SIEMPRE (acierto falso). Correr después de editar cases.json.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const j = JSON.parse(fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), 'cases.json'), 'utf8'));
const FIELDS = ['must', 'mustNot', 'codeMust', 'codeMustNot'];
let bad = 0;
for (const c of j.cases) for (const k of c.checks) for (const f of FIELDS) {
  const p = k[f]; if (!p) continue;
  const problems = [];
  if (/[\u0000-\u001f]/.test(p)) problems.push('carácter de control (¿\\b o \\n sin escapar?)');
  if (/\[sS\]|\[dD\]|\[wW\]/.test(p)) problems.push('clase [sS]/[dD]/[wW] (¿perdió las barras?)');
  if (/(^|[^\\a-zA-Z])s[*+](?![a-zA-Z])/.test(p)) problems.push('"s*" o "s+" suelto (¿era \\s*?)');
  try { new RegExp(p, 'i'); } catch (e) { problems.push('no compila: ' + e.message); }
  if (problems.length) { bad++; console.log(`✗ ${c.id} · ${f}: ${JSON.stringify(p)}\n    ${problems.join(' · ')}`); }
}
console.log(`\n${j.cases.length} casos · patrones con problemas: ${bad}`);
process.exit(bad ? 1 : 0);
