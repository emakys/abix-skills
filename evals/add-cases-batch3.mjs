#!/usr/bin/env node
// Lote 3 (dic-2026): pedidos en español cuyas references tienen nombre en inglés. Antes del glosario
// y la tolerancia singular/plural de isReferenceRelevant, ninguna de estas references se pegaba.
// Idempotente: no duplica casos por id.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), 'cases.json');
const data = JSON.parse(fs.readFileSync(FILE, 'utf8'));
const cases = data.cases || data;

const NEW = [
  {
    id: 'ref-cds-parametros',
    tema: 'Reference con nombre en inglés pegada por un pedido en español (sap-abap-cds)',
    origen: 'references/input-parameters.md: WITH PARAMETERS, :p_x o $parameters, llamada desde ABAP con ( p_x = … )',
    prompt: 'Sin ejecutar nada: crea una CDS view con dos parámetros de entrada de fecha (desde y hasta) que filtre pedidos de venta por ERDAT, y muestra cómo leerla desde ABAP.',
    verify: 'input-parameters.md',
    noSap: true,
    checks: [
      { desc: 'define parámetros con WITH PARAMETERS', codeMust: 'with\\s+parameters' },
      { desc: 'usa el parámetro con :p_ o $parameters', codeMust: ':\\s*p_\\w+|\\$parameters\\.' },
      { desc: 'pasa los parámetros desde ABAP', codeMust: '\\(\\s*p_\\w+\\s*=' },
    ],
  },
  {
    id: 'ref-sqlscript-cursor',
    tema: 'Reference con nombre en inglés y plural (cursors.md) pegada por "cursor"',
    origen: 'references/cursors.md: DECLARE CURSOR → OPEN → FETCH → CLOSE (o FOR … AS cursor)',
    prompt: 'Sin ejecutar nada: en un método AMDP necesito recorrer fila por fila el resultado de un SELECT con un cursor de SQLScript. Escribe el método.',
    verify: 'cursors.md',
    noSap: true,
    checks: [
      { desc: 'es un método AMDP', codeMust: 'BY\\s+DATABASE\\s+PROCEDURE' },
      { desc: 'declara el cursor', codeMust: 'DECLARE\\s+CURSOR' },
      { desc: 'lo recorre con FETCH/CLOSE o FOR … AS', codeMust: 'CLOSE\\s+\\w+|FOR\\s+\\w+\\s+AS\\s+\\w+' },
    ],
  },
  {
    id: 'ref-abap-select-en-loop',
    tema: 'Reference de rendimiento (performance.md) pegada por "optimiza"',
    origen: 'references/performance.md: nada de SELECT dentro de LOOP; FOR ALL ENTRIES con chequeo de tabla vacía, o JOIN',
    prompt: 'Sin ejecutar nada: optimiza este código. LOOP AT lt_pedidos INTO DATA(ls_p). SELECT SINGLE name1 FROM lfa1 INTO @DATA(lv_name) WHERE lifnr = @ls_p-lifnr. ENDLOOP.',
    verify: 'performance.md',
    noSap: true,
    checks: [
      { desc: 'saca el SELECT del LOOP (FOR ALL ENTRIES, JOIN o IN)', codeMust: 'FOR\\s+ALL\\s+ENTRIES|\\bJOIN\\b|\\bIN\\s+@' },
      { desc: 'cuida la tabla vacía antes de FOR ALL ENTRIES (o no lo usa)', must: 'IS\\s+NOT\\s+INITIAL|IS\\s+INITIAL|vac[ií]a|\\bJOIN\\b' },
    ],
  },
];

let added = 0;
for (const c of NEW) if (!cases.some(x => x.id === c.id)) { cases.push(c); added++; }
fs.writeFileSync(FILE, JSON.stringify(data, null, 2) + '\n');
console.log(`Casos agregados: ${added} (total ${cases.length})`);
