#!/usr/bin/env node
// Verifica las consultas SQL que traen las skills contra el diccionario REAL de SAP.
// Pasó en nov-2026: sap-fi-accounting consultaba ACDOCA con HKONT/DMBTR/WRBTR (campos de BSEG que
// no existen en ACDOCA) y T001B con campos inventados; corrida tal cual, SAP respondía
// "Unknown column name HKONT".
//
// Qué hace: extrae los SELECT de los .md (bloques de código), detecta tablas (FROM/JOIN, con alias)
// y campos, y los compara con DD02L/DD03L del sistema conectado (conexión activa de ABIX,
// ~/.codex/sap-adt.env, solo lectura). Las vistas CDS (I_*, C_*…) no están en DD03L: se informan
// como "no verificable" en vez de marcarlas como error.
//
// Uso: node evals/audit-sql-columns.mjs <carpeta-de-skill o archivo.md> [...]
//      node evals/audit-sql-columns.mjs functional/sap-fi-accounting
import fs from 'fs';
import os from 'os';
import path from 'path';
import { pathToFileURL } from 'url';

const targets = process.argv.slice(2);
if (!targets.length) { console.error('Uso: node evals/audit-sql-columns.mjs <carpeta|archivo.md> [...]'); process.exit(2); }
const ABIX_APP = process.env.ABIX_APP || 'C:/sap-cockpit';
const NM = `${ABIX_APP}/src-tauri/mcp-bridge/node_modules`;
const { Client } = await import(pathToFileURL(`${NM}/@modelcontextprotocol/sdk/dist/esm/client/index.js`).href);
const { StdioClientTransport } = await import(pathToFileURL(`${NM}/@modelcontextprotocol/sdk/dist/esm/client/stdio.js`).href);

const transport = new StdioClientTransport({
  command: process.execPath,
  args: [`${NM}/@mcp-abap-adt/core/bin/mcp-abap-adt.js`, '--exposition=readonly', `--env-path=${path.join(os.homedir(), '.codex', 'sap-adt.env')}`],
  env: { ...process.env, NODE_TLS_REJECT_UNAUTHORIZED: '0' }, stderr: 'ignore',
});
const client = new Client({ name: 'abix-sql-audit', version: '1.0.0' });
await client.connect(transport);

async function sql(query, rows = 2000) {
  const r = await client.callTool({ name: 'GetSqlQuery', arguments: { sql_query: query, row_number: rows } }, undefined, { timeout: 300000 });
  const t = r.content?.[0]?.text || '';
  try { return JSON.parse(t).rows || []; } catch { throw new Error(t.slice(0, 200)); }
}

// ── diccionario (con caché por tabla) ──
const fieldsCache = new Map();
async function tableFields(tab) {
  if (fieldsCache.has(tab)) return fieldsCache.get(tab);
  let fields = null;
  const exists = await sql(`SELECT TABNAME, TABCLASS FROM DD02L WHERE TABNAME = '${tab}' AND AS4LOCAL = 'A'`, 1);
  if (exists.length) {
    const rows = await sql(`SELECT FIELDNAME FROM DD03L WHERE TABNAME = '${tab}' AND AS4LOCAL = 'A'`);
    fields = new Set(rows.map(r => r.FIELDNAME).filter(f => f && !f.startsWith('.')));
    // .INCLUDE / .APPEND: traer los campos de la estructura incluida (un nivel)
    const incl = await sql(`SELECT PRECFIELD FROM DD03L WHERE TABNAME = '${tab}' AND AS4LOCAL = 'A' AND FIELDNAME LIKE '.%'`);
    for (const r of incl) if (r.PRECFIELD) { const sub = await tableFields(r.PRECFIELD); if (sub) sub.forEach(f => fields.add(f)); }
  }
  fieldsCache.set(tab, fields);
  return fields;
}

// ── extracción de consultas ──
const SQL_WORDS = new Set(('SELECT FROM WHERE AND OR NOT IN AS ON JOIN INNER LEFT RIGHT OUTER CROSS GROUP BY ORDER HAVING ' +
  'ASC DESC ASCENDING DESCENDING DISTINCT SUM COUNT MIN MAX AVG CASE WHEN THEN ELSE END LIKE BETWEEN IS NULL UP TO ROWS SINGLE ' +
  'INTO TABLE DATA FIELDS UNION ALL EXISTS COALESCE CAST CONCAT SUBSTRING LENGTH UPPER LOWER ABS ROUND ' +
  'TOP LIMIT OFFSET WITH CLIENT SPECIFIED BYPASSING BUFFER APPENDING CORRESPONDING OF FOR ENTRIES ' +
  'DATS_DAYS_BETWEEN DIVISION CURRENT_DATE SY DATUM FETCH FIRST NEXT ONLY NULLIF IFNULL DATEDIFF ADD_DAYS DAYS_BETWEEN ' +
  'TO_DATE TO_CHAR TO_DECIMAL CURRENT_TIMESTAMP CURRENT_UTCTIMESTAMP EXTRACT YEAR MONTH DAY OVER PARTITION ROW_NUMBER RANK ' +
  'LEAD LAG STRING_AGG LEFT RIGHT TRIM LTRIM RTRIM REPLACE INSTR LPAD RPAD MOD FLOOR CEIL DECIMAL INTEGER INT CHAR VARCHAR ' +
  'NVARCHAR DATE TRUE FALSE X').split(' '));
const isIdent = s => /^[A-Z][A-Z0-9_]{1,29}$/.test(s);

function extractStatements(md) {
  const out = [];
  for (const m of md.matchAll(/```[^\n]*\n([\s\S]*?)```/g)) {
    const block = m[1];
    const chunks = block.split(/\n\s*\n|\n\s*--[^\n]*\n|;/);
    for (const c of chunks) {
      const s = c.replace(/^\s*--.*$/gm, '').trim();
      // solo sentencias que empiezan con SELECT/WITH (descarta prosa dentro de bloques de código)
      if (/^(SELECT|WITH)\b/i.test(s) && /\bFROM\b/i.test(s) && !/\bfrom\s+@|\bDATA\(/i.test(s)) out.push(s);
    }
  }
  return out;
}

function analyze(stmt) {
  const clean = stmt.replace(/'[^']*'/g, "''").replace(/\{[^}]*\}/g, 'X').replace(/@\w+/g, 'X');
  const tables = new Map(); // alias -> table
  for (const m of clean.matchAll(/\b(?:FROM|JOIN)\s+([A-Z_\/][A-Z0-9_\/]*)(?:\s+(?:AS\s+)?([A-Z_][A-Z0-9_]*))?/gi)) {
    const tab = m[1].toUpperCase(); const alias = (m[2] || '').toUpperCase();
    tables.set(tab, tab);
    if (alias && !SQL_WORDS.has(alias)) tables.set(alias, tab);
  }
  const outAliases = new Set([...clean.matchAll(/ASs+([A-Z_][A-Z0-9_]*)/gi)].map(m => m[1].toUpperCase()));
  const cols = [];
  // campos calificados alias.CAMPO / alias~CAMPO
  for (const m of clean.matchAll(/\b([A-Z_][A-Z0-9_]*)[.~]([A-Z_][A-Z0-9_]*)/gi)) {
    const a = m[1].toUpperCase(); if (tables.has(a)) cols.push({ col: m[2].toUpperCase(), tab: tables.get(a) });
  }
  // campos sin calificar
  const noQual = clean.replace(/\b[A-Z_][A-Z0-9_]*[.~][A-Z_][A-Z0-9_]*/gi, ' ')
    .replace(/\bAS\s+[A-Z_][A-Z0-9_]*/gi, ' ').replace(/\b(?:FROM|JOIN)\s+[A-Z_\/][A-Z0-9_\/]*(?:\s+(?:AS\s+)?[A-Z_][A-Z0-9_]*)?/gi, ' ');
  for (const tok of noQual.split(/[^A-Za-z0-9_]+/)) {
    const t = tok.toUpperCase();
    if (!tok || tok !== t || !isIdent(t) || SQL_WORDS.has(t) || tables.has(t) || /^\d/.test(t)) continue;
    cols.push({ col: t, tab: null });
  }
  return { tables: [...new Set(tables.values())], cols };
}

const files = targets.flatMap(t => {
  const p = path.resolve(t);
  if (fs.statSync(p).isFile()) return [p];
  const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : e.name.endsWith('.md') ? [path.join(d, e.name)] : []);
  return walk(p);
});

let nStmts = 0, nBad = 0; const unverifiable = new Set(); const report = [];
for (const file of files) {
  const md = fs.readFileSync(file, 'utf8');
  for (const stmt of extractStatements(md)) {
    nStmts++;
    const { tables, cols } = analyze(stmt);
    const known = new Map();
    for (const t of tables) { const f = await tableFields(t); if (f) known.set(t, f); else unverifiable.add(t); }
    if (!known.size) continue;
    // ABAP SQL (SQL libre de ADT): con alias va A~CAMPO; A.CAMPO corta la sentencia ("Only one SELECT statement is allowed")
    const dotAlias = [...stmt.matchAll(/([A-Za-z_][A-Za-z0-9_]*).([A-Za-z_][A-Za-z0-9_]*)/g)].filter(m => tables.includes(m[1].toUpperCase()) || [...stmt.matchAll(/ASs+([A-Za-z_]w*)/gi)].some(x => x[1].toUpperCase() === m[1].toUpperCase())).map(m => m[0]);
    const missingTables = tables.filter(t => !known.has(t) && !/^[ICPAER]_|^[ZY]/.test(t));
    const bad = [];
    for (const { col, tab } of cols) {
      if (tab) { if (known.has(tab) && !known.get(tab).has(col)) bad.push(`${tab}.${col}`); continue; }
      if (tables.some(t => !known.has(t))) continue;            // hay una tabla/vista no verificable: no adivinar
      if (![...known.values()].some(f => f.has(col))) bad.push(col);
    }
    if (dotAlias.length) bad.push(...dotAlias.map(d => `${d} (usar ~, no .)`));
    if (bad.length || missingTables.length) {
      nBad++;
      report.push({ file: path.relative(process.cwd(), file), tables: tables.join(', '), bad: [...new Set(bad)], missingTables, sql: stmt.split('\n')[0].slice(0, 100) });
    }
  }
}
await client.close();

for (const r of report) {
  console.log(`✗ ${r.file}  [${r.tables}]`);
  if (r.missingTables.length) console.log(`    tabla inexistente: ${r.missingTables.join(', ')}`);
  if (r.bad.length) console.log(`    campos inexistentes: ${r.bad.join(', ')}`);
  console.log(`    ${r.sql}`);
}
console.log(`\nConsultas revisadas: ${nStmts} · con errores: ${nBad}`);
if (unverifiable.size) console.log(`No verificables (vistas CDS o no existen en este sistema): ${[...unverifiable].sort().join(', ')}`);
process.exit(nBad ? 1 : 0);
