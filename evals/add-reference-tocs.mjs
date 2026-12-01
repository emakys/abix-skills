#!/usr/bin/env node
// Agrega un índice ("## Contents") a las references de más de 100 líneas que no tienen uno, para que el
// modelo vea el alcance del archivo al abrirlo con Read aunque solo lea el comienzo (guía de buenas
// prácticas de Agent Skills). El índice sale de los títulos `##` (o `###` si hay menos de 3 `##`),
// sin contar los que están dentro de bloques de código. Va justo debajo del título `#`, entre
// marcas `<!-- abix:toc -->` … `<!-- /abix:toc -->`: re-ejecutar lo regenera, no lo duplica.
// Las references de secondsky se pisan en cada sync: correrlo de nuevo después.
//
// Uso: node evals/add-reference-tocs.mjs core [btp ui …]   (carpetas de categoría; por defecto core)
//      node evals/add-reference-tocs.mjs --check core     (solo informa)
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const check = args.includes('--check');
const cats = args.filter(a => !a.startsWith('--'));
const MIN_LINES = 100;
const START = '<!-- abix:toc -->';
const END = '<!-- /abix:toc -->';
// Un índice escrito a mano por el autor (no el nuestro).
const OWN_TOC = /^#{1,3}\s*(table of contents|contents|toc|índice|contenido)\s*$/im;

function headings(lines, level) {
  const out = [];
  let fence = false;
  for (const l of lines) {
    if (/^\s*(```|~~~)/.test(l)) { fence = !fence; continue; }
    if (fence) continue;
    const m = l.match(level === 2 ? /^##\s+(.+?)\s*#*\s*$/ : /^###\s+(.+?)\s*#*\s*$/);
    if (m) out.push(m[1].replace(/[`*]/g, '').trim());
  }
  return out;
}

const report = { added: [], skipped: [] };
for (const cat of (cats.length ? cats : ['core'])) {
  const catDir = path.join(ROOT, cat);
  if (!fs.existsSync(catDir)) { console.error(`No existe: ${cat}`); process.exit(2); }
  for (const skill of fs.readdirSync(catDir)) {
    const refDir = path.join(catDir, skill, 'references');
    if (!fs.existsSync(refDir)) continue;
    for (const file of fs.readdirSync(refDir).filter(f => f.endsWith('.md'))) {
      const f = path.join(refDir, file);
      let text = fs.readFileSync(f, 'utf8');
      const eol = text.includes('\r\n') ? '\r\n' : '\n';
      // Quitar un índice nuestro previo para regenerarlo.
      text = text.replace(new RegExp(`${START}[\\s\\S]*?${END}\\r?\\n\\r?\\n?`), '');
      const lines = text.split(/\r?\n/);
      const rel = path.relative(ROOT, f).replace(/\\/g, '/');
      if (lines.length <= MIN_LINES) continue;
      if (OWN_TOC.test(text)) { report.skipped.push(`${rel} (ya tiene índice)`); continue; }
      let items = headings(lines, 2);
      if (items.length < 3) items = headings(lines, 3);
      if (items.length < 3) { report.skipped.push(`${rel} (menos de 3 títulos)`); continue; }
      const toc = [START, '## Contents', '', ...items.map(h => `- ${h}`), END, ''].join(eol);
      // Debajo del primer título `#` (fuera de bloques de código); si no hay, al principio.
      let at = -1, fence = false;
      for (let i = 0; i < lines.length; i++) {
        if (/^\s*(```|~~~)/.test(lines[i])) { fence = !fence; continue; }
        if (!fence && /^#\s+/.test(lines[i])) { at = i; break; }
      }
      const out = at >= 0
        ? [...lines.slice(0, at + 1), '', toc, ...lines.slice(at + 1).join(eol).replace(/^(\r?\n)+/, '').split(/\r?\n/)]
        : [toc, ...lines];
      if (!check) fs.writeFileSync(f, out.join(eol));
      report.added.push(`${rel} (${items.length} secciones)`);
    }
  }
}
console.log(`${check ? 'Recibirían' : 'Con'} índice: ${report.added.length}`);
for (const a of report.added) console.log(`  + ${a}`);
if (report.skipped.length) { console.log(`Sin cambios: ${report.skipped.length}`); for (const s of report.skipped) console.log(`  · ${s}`); }
