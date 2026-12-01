#!/usr/bin/env node
// Quita de las skills sincronizadas desde secondsky las menciones a skills que ABIX no distribuye
// (decisión de ago-2026, ratificada 30-nov-2026: fuera del alcance de ABIX) y al script
// `npm run validate:mcp-security`, que solo existe en el repo de origen. Recorre SKILL.md y
// references/*.md. Re-ejecutable: correr después de cada sync con secondsky.
//
// Uso: node evals/fix-dead-skill-links.mjs           (aplica)
//      node evals/fix-dead-skill-links.mjs --check   (solo informa; sale con 1 si queda algo)
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const check = process.argv.includes('--check');
const DEAD = [
  'sap-dependency-security', 'sap-cloud-sdk-ai-python', 'sap-btp-cloud-identity-services',
  'sap-browser-automation', 'sap-sac-test-automation',
];

// Reemplazos de frases (texto upstream en inglés). Orden: de lo más específico a lo general.
const MANUAL = 'the user signs in manually in the browser (no shared browser-automation skill is bundled)';
const PHRASES = [
  // sap-dependency-security / validate:mcp-security
  [/ ?MCP package pins are governed by \*\*sap-dependency-security\*\* and validated by `npm run validate:mcp-security`\./g, ''],
  [/, governed by \*\*sap-dependency-security\*\* and validated by `npm run validate:mcp-security`;/g, ';'],
  [/Use \*\*sap-dependency-security\*\* before changing the trusted fork or commit pin because/g, 'Review the trusted fork or commit pin carefully before changing it because'],
  [/Use \*\*sap-dependency-security\*\* before changing this pin because/g, 'Review this pin carefully before changing it because'],
  // sap-browser-automation (sqlscript, datasphere, sac-planning, sac-scripting)
  [/use `sap-browser-automation` for the browser\/authentication layer and load local/g, `${MANUAL}; load local`],
  [/use (the shared )?`sap-browser-automation`( skill)? for [^.]*?(and )?recovery\./g, `${MANUAL}.`],
  [/shared `sap-browser-automation` for [^;]*;/g, 'manual sign-in by the user;'],
  [/; use shared `sap-browser-automation` for [^\n]*?and recovery/g, ''],
  [/ for the shared `sap-browser-automation` (Edge\/CDP and authentication layer|authentication, Edge\/CDP, and recovery layer)/g, ' (Edge/CDP inspection boundaries)'],
  [/validate page and widget readiness with `sap-sac-test-automation`\. If authenticated tenant control is unavailable, follow `sap-browser-automation` and the local/g,
    'validate page and widget readiness in the browser. If authenticated tenant control is unavailable, follow the local'],
  // docs/project/package-evidence/*.json: archivos del repo de origen que ABIX no distribuye
  [/Version evidence: `docs\/project\/package-evidence\/[^`]*`\. This is package-registry evidence only, not live AI Core runtime evidence\.\r?\n?/g, ''],
  [/ in `docs\/project\/package-evidence\/([0-9-]+)\.json`/g, ' (package-registry evidence of $1)'],
  // references/edge-cdp-control.md: párrafo que apunta a la capa compartida
  [/Use the shared browser layer at\r?\n`[^`]*sap-browser-automation[^`]*`\r?\n[\s\S]*?when the user approves copying an authenticated Edge profile\./g,
    'The user signs in manually in the browser; ABIX does not bundle a shared browser-automation skill. Start\nEdge with remote debugging (loopback CDP) only with the user\'s approval, never copy an authenticated\nprofile without explicit consent, and keep to the boundaries below.'],
];
// Viñetas de "Related Skills" que apuntan a una skill inexistente: se borra la línea entera.
const BULLET = new RegExp(`^- \\*\\*(${DEAD.join('|')})\\*\\*:.*\\r?\\n`, 'gm');

function files(dir) {
  const out = [];
  const skill = path.join(dir, 'SKILL.md');
  if (fs.existsSync(skill)) out.push(skill);
  const refs = path.join(dir, 'references');
  if (fs.existsSync(refs)) for (const f of fs.readdirSync(refs)) if (f.endsWith('.md')) out.push(path.join(refs, f));
  return out;
}

let changed = 0;
const left = [];
for (const cat of fs.readdirSync(ROOT)) {
  const catDir = path.join(ROOT, cat);
  if (!fs.statSync(catDir).isDirectory() || cat.startsWith('.') || cat === 'abix-fuente' || cat === 'evals') continue;
  for (const name of fs.readdirSync(catDir)) {
    // plugin.json de secondsky declara agents/commands/hooks del plugin original que ABIX no distribuye.
    const pj = path.join(catDir, name, 'plugin.json');
    if (fs.existsSync(pj)) {
      const plugin = JSON.parse(fs.readFileSync(pj, 'utf8'));
      const phantom = ['agents', 'commands', 'hooks'].filter(k => k in plugin &&
        !fs.existsSync(path.join(catDir, name, k)));
      if (phantom.length) {
        changed++;
        for (const k of phantom) delete plugin[k];
        if (!check) fs.writeFileSync(pj, JSON.stringify(plugin, null, 2) + '\n');
      }
    }
    for (const f of files(path.join(catDir, name))) {
      const before = fs.readFileSync(f, 'utf8');
      let s = before.replace(BULLET, '');
      for (const [re, to] of PHRASES) s = s.replace(re, to);
      if (s !== before) { changed++; if (!check) fs.writeFileSync(f, s); }
      for (const d of [...DEAD, 'validate:mcp-security']) if (s.includes(d)) left.push(`${path.relative(ROOT, f)}: ${d}`);
    }
  }
}
console.log(`${check ? 'Por corregir' : 'Corregidos'}: ${changed} archivos`);
if (left.length) { console.log('Quedan menciones (revisar a mano):\n  ' + left.join('\n  ')); process.exit(check ? 1 : 0); }
