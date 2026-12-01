#!/usr/bin/env node
// Descubrimiento de FI-CA en el sistema conectado (solo lectura, diccionario y customizing; sin datos
// de clientes). Sirvió para escribir la skill sap-fi-ca: nada de nombres de memoria.
//
// Uso: node evals/discover-fica.mjs [idioma=S]
import os from 'os';
import path from 'path';
import { pathToFileURL } from 'url';

const LANG = process.argv[2] || 'S';
const NM = `${process.env.ABIX_APP || 'C:/sap-cockpit'}/src-tauri/mcp-bridge/node_modules`;
const { Client } = await import(pathToFileURL(`${NM}/@modelcontextprotocol/sdk/dist/esm/client/index.js`).href);
const { StdioClientTransport } = await import(pathToFileURL(`${NM}/@modelcontextprotocol/sdk/dist/esm/client/stdio.js`).href);
const c = new Client({ name: 'discover-fica', version: '1' });
await c.connect(new StdioClientTransport({
  command: process.execPath,
  args: [`${NM}/@mcp-abap-adt/core/bin/mcp-abap-adt.js`, '--exposition=readonly', `--env-path=${path.join(os.homedir(), '.codex', 'sap-adt.env')}`],
  env: { ...process.env, NODE_TLS_REJECT_UNAUTHORIZED: '0' }, stderr: 'ignore',
}));
async function q(title, sql, rows = 200) {
  const r = await c.callTool({ name: 'GetSqlQuery', arguments: { sql_query: sql, row_number: rows } }, undefined, { timeout: 180000 });
  const t = r.content?.[0]?.text || '';
  try {
    const j = JSON.parse(t);
    console.log(`\n## ${title} (${j.rows?.length ?? 0} filas)`);
    for (const row of j.rows || []) console.log('  ' + Object.values(row).map(v => String(v).trim()).join(' | '));
  } catch { console.log(`\n## ${title} → ERROR: ${t.slice(0, 200)}`); }
}
const TABLES = ['FKKVK', 'FKKVKP', 'DFKKKO', 'DFKKOP', 'DFKKOPK', 'DFKKLOCKS', 'FKKMAKO', 'FKKMAZE', 'DFKKZK', 'DFKKZP',
  'DFKKRK', 'DFKKRP', 'DFKKCOH', 'TFKHVO', 'TFKHVOT', 'TFKTVO', 'TFKTVOT', 'TFK033D', 'TFKFBM', 'TFKFBS', 'TFKFBC', 'TFK001B',
  'DFKKRAPT', 'DFKKRDI', 'DFKKIA', 'DFKKCJ', 'DFKKPRH', 'DFKKOPW', 'DFKKMOP', 'DFKKSUMC', 'TFK047X', 'TFKIVV', 'DFKKORDERS',
  'DFKK_VT_H', 'DFKKTHI', 'DFKKREPT', 'DFKKREPZ', 'DFKKOPKC'];

await q('SAP_BASIS / componentes FI-CA', "SELECT COMPONENT, RELEASE, EXTRELEASE FROM CVERS WHERE COMPONENT IN ( 'SAP_BASIS', 'S4CORE', 'SAP_APPL', 'IS-PS-CA', 'FI-CA', 'IS-UT', 'FI-CAX' )");
for (let i = 0; i < TABLES.length; i += 6) {
  const list = TABLES.slice(i, i + 6).map(t => `'${t}'`).join(', ');
  await q(`Existen (${TABLES.slice(i, i + 6).join(' ')})`, `SELECT TABNAME, TABCLASS FROM DD02L WHERE TABNAME IN ( ${list} ) AND AS4LOCAL = 'A'`);
}
await q('Descripción de tablas', `SELECT TABNAME, DDTEXT FROM DD02T WHERE DDLANGUAGE = '${LANG}' AND TABNAME LIKE 'DFKK%' AND AS4LOCAL = 'A'`, 400);
for (const t of ['FKKVK', 'FKKVKP', 'DFKKKO', 'DFKKOP', 'DFKKLOCKS', 'FKKMAKO', 'DFKKZP', 'DFKKRP']) {
  await q(`Campos de ${t}`, `SELECT FIELDNAME, KEYFLAG, ROLLNAME FROM DD03L WHERE TABNAME = '${t}' AND AS4LOCAL = 'A' ORDER BY POSITION`, 300);
}
await q('Dominio APPLK_KK (área de aplicación)', `SELECT DOMVALUE_L, DDTEXT FROM DD07T WHERE DOMNAME = 'APPLK_KK' AND DDLANGUAGE = '${LANG}'`);
await q('Dominio AUGRD_KK (motivo de compensación)', `SELECT DOMVALUE_L, DDTEXT FROM DD07T WHERE DOMNAME = 'AUGRD_KK' AND DDLANGUAGE = '${LANG}'`);
await q('Transacciones FP*', `SELECT TCODE, TTEXT FROM TSTCT WHERE SPRSL = '${LANG}' AND TCODE LIKE 'FP%'`, 400);
await q('Transacciones FK*/FQ*', `SELECT TCODE, TTEXT FROM TSTCT WHERE SPRSL = '${LANG}' AND ( TCODE LIKE 'FQ%' OR TCODE LIKE 'FKK%' )`, 300);
await q('Uso: documentos por área de aplicación', 'SELECT APPLK, COUNT(*) AS N FROM DFKKKO GROUP BY APPLK');
await q('Uso: tipos de bloqueo (DFKKLOCKS)', 'SELECT PROID, COUNT(*) AS N FROM DFKKLOCKS GROUP BY PROID');
await c.close();
