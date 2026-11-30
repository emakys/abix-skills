// Pasa cada consulta ```sql``` de los .md a UNA línea y avisa las de más de 255 caracteres.
// Motivo (verificado en ECC, SAP_BASIS 7.50, 30-nov-2026): el SQL libre de ADT une las líneas SIN
// espacio ("FROM DD02L" + "WHERE" → "DD02LWHERE") y una línea de más de 255 caracteres falla (y si el
// Parche 8 la parte, también falla en 7.50). En S/4HANA una línea funciona igual: es el formato común.
// Uso: node evals/single-line-queries.mjs <carpeta> [--apply]
import fs from 'fs';
import path from 'path';

const [dir, flag] = process.argv.slice(2);
const apply = flag === '--apply';
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : e.name.endsWith('.md') ? [path.join(d, e.name)] : []);
let total = 0, long = 0;
for (const f of walk(path.resolve(dir))) {
  const src = fs.readFileSync(f, 'utf8');
  const out = src.replace(/```sql\r?\n([\s\S]*?)```/g, (m, body) => {
    const one = body.replace(/\s+/g, ' ').replace(/\( /g, '( ').trim();
    total++;
    if (one.length > 255) { long++; console.log(`> 255 (${one.length}) ${path.relative(process.cwd(), f)}: ${one.slice(0, 90)}…`); }
    return '```sql\n' + one + '\n```';
  });
  if (apply && out !== src) fs.writeFileSync(f, out);
}
console.log(`\nconsultas: ${total} · de más de 255 caracteres: ${long}${apply ? ' · aplicado' : ' (sin --apply no se escribe)'}`);
