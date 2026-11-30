#!/usr/bin/env node
// EJECUTA las consultas SQL de un .md de skill contra el sistema conectado (solo lectura, GetSqlQuery),
// reemplazando los {marcadores} con valores de prueba. Complementa a audit-sql-columns.mjs: aquel valida
// nombres contra el diccionario; este prueba que la sentencia corre (atrapó, p. ej., alias con punto).
// Los valores de prueba se pasan aparte y NO quedan en la skill: la skill es genérica para cualquier
// sistema; una consulta que devuelve 0 filas en el sistema de prueba igual cuenta como válida.
//
// Uso: node evals/run-skill-queries.mjs <archivo.md> '{"sociedad":"1001","idioma":"S"}'
import fs from 'fs';
import os from 'os';
import path from 'path';
import { pathToFileURL } from 'url';

const [file, valuesJson = '{}'] = process.argv.slice(2);
if (!file) { console.error("Uso: node evals/run-skill-queries.mjs <archivo.md> '{\"marcador\":\"valor\"}'"); process.exit(2); }
const values = JSON.parse(valuesJson);
const md = fs.readFileSync(file, 'utf8');
const queries = [...md.matchAll(/```sql\r?\n([\s\S]*?)```/g)].map(m => m[1].trim());

const ABIX_APP = process.env.ABIX_APP || 'C:/sap-cockpit';
const NM = `${ABIX_APP}/src-tauri/mcp-bridge/node_modules`;
const { Client } = await import(pathToFileURL(`${NM}/@modelcontextprotocol/sdk/dist/esm/client/index.js`).href);
const { StdioClientTransport } = await import(pathToFileURL(`${NM}/@modelcontextprotocol/sdk/dist/esm/client/stdio.js`).href);
const client = new Client({ name: 'abix-run-queries', version: '1.0.0' });
await client.connect(new StdioClientTransport({
  command: process.execPath,
  args: [`${NM}/@mcp-abap-adt/core/bin/mcp-abap-adt.js`, '--exposition=readonly', `--env-path=${path.join(os.homedir(), '.codex', 'sap-adt.env')}`],
  env: { ...process.env, NODE_TLS_REJECT_UNAUTHORIZED: '0' }, stderr: 'ignore',
}));

let ok = 0; const missing = new Set();
for (const [i, q] of queries.entries()) {
  const sql = q.replace(/\{(\w+)\}/g, (_, k) => { if (!(k in values)) missing.add(k); return values[k] ?? `{${k}}`; });
  const head = q.split('\n')[0].slice(0, 60).padEnd(61);
  if ([...missing].some(k => q.includes(`{${k}}`))) { console.log(`${String(i + 1).padStart(2)} ${head} SIN VALOR para: ${[...missing].filter(k => q.includes(`{${k}}`)).join(', ')}`); continue; }
  const r = await client.callTool({ name: 'GetSqlQuery', arguments: { sql_query: sql, row_number: 2 } }, undefined, { timeout: 300000 });
  const t = r.content?.[0]?.text || '';
  try { const j = JSON.parse(t); ok++; console.log(`${String(i + 1).padStart(2)} ${head} OK  filas: ${j.total_rows}`); }
  catch { console.log(`${String(i + 1).padStart(2)} ${head} ERROR ${t.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(0, 110)}`); }
}
await client.close();
console.log(`\nEjecutadas sin error: ${ok} de ${queries.length}${missing.size ? ` · marcadores sin valor: ${[...missing].join(', ')}` : ''}`);
process.exit(ok === queries.length ? 0 : 1);
