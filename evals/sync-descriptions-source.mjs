// Regenera el mapa D de apply-descriptions.mjs a partir de las descripciones vigentes en los SKILL.md,
// para que re-aplicarlo no pise las descripciones nuevas con versiones viejas.
import fs from 'fs';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const yaml = (await import(pathToFileURL('C:/sap-cockpit/node_modules/js-yaml/index.js').href)).default;
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.json'), 'utf8'));
const lines = [];
for (const s of manifest.skills) {
  const fm = fs.readFileSync(path.join(ROOT, s.path, 'SKILL.md'), 'utf8').match(/^---\r?\n([\s\S]*?)\r?\n---/)[1];
  const desc = yaml.load(fm).description.replace(/\s+/g, ' ').trim();
  lines.push(`  '${s.id}': ${JSON.stringify(desc).replace(/^"|"$/g, "'").replace(/\\"/g, '"')},`);
}
const file = path.join(HERE, 'apply-descriptions.mjs');
let src = fs.readFileSync(file, 'utf8');
const a = src.indexOf('const D = {'); const b = src.indexOf('\n};', a);
src = src.slice(0, a) + 'const D = {\n' + lines.join('\n') + src.slice(b);
fs.writeFileSync(file, src);
console.log(`mapa D regenerado: ${lines.length} descripciones`);
