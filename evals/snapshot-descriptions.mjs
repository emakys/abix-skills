// Imprime (o compara) las descripciones de todas las skills ya parseadas desde el YAML, para comprobar
// que reformatear el frontmatter no cambia el contenido. Uso: node evals/snapshot-descriptions.mjs > a.json
import fs from 'fs';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const yaml = (await import(pathToFileURL('C:/sap-cockpit/node_modules/js-yaml/index.js').href)).default;
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.json'), 'utf8'));
const out = {};
for (const s of manifest.skills) {
  const fm = yaml.load(fs.readFileSync(path.join(ROOT, s.path, 'SKILL.md'), 'utf8').match(/^---\r?\n([\s\S]*?)\r?\n---/)[1]);
  out[s.id] = { description: fm.description.replace(/\s+/g, ' ').trim(), module: fm.module || null, name: fm.name };
}
console.log(JSON.stringify(out, null, 1));
