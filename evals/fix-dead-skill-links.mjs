#!/usr/bin/env node
// Quita de las skills sincronizadas desde secondsky las menciones a skills que ABIX no distribuye
// (sap-dependency-security, sap-cloud-sdk-ai-python) y al script `npm run validate:mcp-security`, que
// solo existe en el repo de origen. Re-ejecutable: correr después de cada sync con secondsky.
//
// Uso: node evals/fix-dead-skill-links.mjs           (aplica)
//      node evals/fix-dead-skill-links.mjs --check   (solo informa; sale con 1 si queda algo)
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const check = process.argv.includes('--check');
const DEAD = ['sap-dependency-security', 'sap-cloud-sdk-ai-python', 'sap-btp-cloud-identity-services'];
// sap-browser-automation: se borra su viñeta, pero 4 skills (sqlscript, datasphere, sac-planning,
// sac-scripting) le delegan la inspección por navegador en prosa y en references/edge-cdp-control.md.
// Eso no se arregla con un reemplazo: se informa aparte, sin hacer fallar --check.
const DEAD_BULLET_ONLY = ['sap-browser-automation'];

// Reemplazos de frases (texto upstream en inglés). Orden: de lo más específico a lo general.
const PHRASES = [
  [/ ?MCP package pins are governed by \*\*sap-dependency-security\*\* and validated by `npm run validate:mcp-security`\./g, ''],
  [/, governed by \*\*sap-dependency-security\*\* and validated by `npm run validate:mcp-security`;/g, ';'],
  [/Use \*\*sap-dependency-security\*\* before changing the trusted fork or commit pin because/g, 'Review the trusted fork or commit pin carefully before changing it because'],
  [/Use \*\*sap-dependency-security\*\* before changing this pin because/g, 'Review this pin carefully before changing it because'],
];
// Viñetas de "Related Skills" que apuntan a una skill inexistente: se borra la línea entera.
const BULLET = new RegExp(`^- \\*\\*(${[...DEAD, ...DEAD_BULLET_ONLY].join('|')})\\*\\*:.*\\r?\\n`, 'gm');
const prose = [];

let changed = 0;
const left = [];
for (const cat of fs.readdirSync(ROOT)) {
  const catDir = path.join(ROOT, cat);
  if (!fs.statSync(catDir).isDirectory() || cat.startsWith('.') || cat === 'abix-fuente') continue;
  for (const name of fs.readdirSync(catDir)) {
    const f = path.join(catDir, name, 'SKILL.md');
    if (!fs.existsSync(f)) continue;
    const before = fs.readFileSync(f, 'utf8');
    let s = before.replace(BULLET, '');
    for (const [re, to] of PHRASES) s = s.replace(re, to);
    if (s !== before) { changed++; if (!check) fs.writeFileSync(f, s); }
    for (const d of [...DEAD, 'validate:mcp-security']) if (s.includes(d)) left.push(`${cat}/${name}: ${d}`);
    for (const d of DEAD_BULLET_ONLY) if (s.includes(d)) prose.push(`${cat}/${name}`);
  }
}
console.log(`${check ? 'Por corregir' : 'Corregidas'}: ${changed} skills`);
if (prose.length) console.log(`Pendiente (prosa, a mano): delegan en sap-browser-automation → ${prose.join(', ')}`);
if (left.length) { console.log('Quedan menciones (revisar a mano):\n  ' + left.join('\n  ')); process.exit(check ? 1 : 0); }
