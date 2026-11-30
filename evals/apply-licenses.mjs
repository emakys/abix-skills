#!/usr/bin/env node
// Deja en regla las licencias de las skills de terceros (re-ejecutable, idempotente):
//  - secondsky/sap-skills (GPL-3.0): LICENSE con el texto completo + aviso de modificación en el
//    frontmatter (GPL-3.0 §5a: "prominent notices stating that you modified it").
//  - likweitan/abap-skills (MIT): LICENSE con el aviso de copyright y permiso.
// Las skills sin `repository` de terceros en plugin.json son autoría ABIX y no se tocan.
// Correr de nuevo tras cada sync con secondsky (el sync reemplaza SKILL.md).
//
// Uso: node evals/apply-licenses.mjs <gpl-3.0.txt> <mit-likweitan.txt>
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const [gplFile, mitFile] = process.argv.slice(2);
if (!gplFile || !mitFile) { console.error('Uso: node evals/apply-licenses.mjs <gpl-3.0.txt> <mit-likweitan.txt>'); process.exit(2); }
const GPL = fs.readFileSync(gplFile, 'utf8');
const MIT = fs.readFileSync(mitFile, 'utf8');
if (!GPL.includes('Version 3, 29 June 2007')) throw new Error('el texto GPL no es la versión 3');
if (!MIT.includes('Copyright (c)')) throw new Error('el texto MIT no trae el aviso de copyright');

const NOTICE_KEY = 'abix_modifications';
const NOTICE = `  ${NOTICE_KEY}: "Modificado por ABIX Studio (desde 2026-08): descripción en español en el frontmatter y secciones marcadas ABIX. Distribuido bajo GPL-3.0 (ver LICENSE)."`;

const out = { gpl: [], mit: [], abix: [] };
for (const cat of fs.readdirSync(ROOT)) {
  const catDir = path.join(ROOT, cat);
  if (!fs.statSync(catDir).isDirectory() || cat.startsWith('.') || cat === 'evals' || cat === 'abix-fuente') continue;
  for (const name of fs.readdirSync(catDir)) {
    const dir = path.join(catDir, name);
    const pj = path.join(dir, 'plugin.json');
    if (!fs.existsSync(pj)) continue;
    const plugin = JSON.parse(fs.readFileSync(pj, 'utf8'));
    const repo = plugin.repository || '';
    if (repo.includes('secondsky/sap-skills')) {
      fs.writeFileSync(path.join(dir, 'LICENSE'), GPL);
      const skillMd = path.join(dir, 'SKILL.md');
      let s = fs.readFileSync(skillMd, 'utf8');
      if (!s.includes(`${NOTICE_KEY}:`)) {
        // Primera línea del bloque metadata: dentro del frontmatter (antes del segundo ---).
        const end = s.indexOf('\n---', 4);
        const idx = s.indexOf('\nmetadata:\n');
        if (idx < 0 || idx > end) throw new Error(`${cat}/${name}: sin bloque metadata en el frontmatter`);
        const at = idx + '\nmetadata:\n'.length;
        s = s.slice(0, at) + NOTICE + '\n' + s.slice(at);
        fs.writeFileSync(skillMd, s);
      }
      out.gpl.push(`${cat}/${name}`);
    } else if (repo.includes('likweitan/abap-skills')) {
      fs.writeFileSync(path.join(dir, 'LICENSE'), MIT);
      out.mit.push(`${cat}/${name}`);
    } else {
      out.abix.push(`${cat}/${name}`);
    }
  }
}
console.log(`GPL-3.0 (secondsky): ${out.gpl.length}\nMIT (likweitan): ${out.mit.length} → ${out.mit.join(', ')}\nABIX: ${out.abix.length}`);
