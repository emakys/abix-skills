#!/usr/bin/env node
// Reconstruye los nombres de campo SAP corrompidos con "ESSION" (GJESSION = GJAHR, WAESSION = WAERS,
// PRUESSION = PRUEFLOS, LOESSION = LOEKZ…). Defecto del texto generado originalmente (presente desde el
// commit inicial de may-2026); NO es un reemplazo uniforme, así que no se puede revertir con regex.
//
// Método por cada token: prefijo (lo que va antes de ESSION) + dígito final → candidatos = campos
// REALES (DD03L del sistema conectado) de las tablas del contexto que empiezan con ese prefijo y
// terminan con ese dígito. Contexto = tablas del FROM/JOIN si el token está en una consulta; si no,
// tablas SAP nombradas en ±15 líneas. Solo se reemplaza con UN candidato; el resto se informa.
//
// Uso: node evals/fix-ession-corruption.mjs <carpeta-skill> [--apply]
import fs from 'fs';
import os from 'os';
import path from 'path';
import { pathToFileURL } from 'url';

const target = process.argv[2]; const apply = process.argv.includes('--apply');
if (!target) { console.error('Uso: node evals/fix-ession-corruption.mjs <carpeta-skill> [--apply]'); process.exit(2); }
const ABIX_APP = process.env.ABIX_APP || 'C:/sap-cockpit';
const NM = `${ABIX_APP}/src-tauri/mcp-bridge/node_modules`;
const { Client } = await import(pathToFileURL(`${NM}/@modelcontextprotocol/sdk/dist/esm/client/index.js`).href);
const { StdioClientTransport } = await import(pathToFileURL(`${NM}/@modelcontextprotocol/sdk/dist/esm/client/stdio.js`).href);
const client = new Client({ name: 'abix-ession-fix', version: '1.0.0' });
await client.connect(new StdioClientTransport({
  command: process.execPath,
  args: [`${NM}/@mcp-abap-adt/core/bin/mcp-abap-adt.js`, '--exposition=readonly', `--env-path=${path.join(os.homedir(), '.codex', 'sap-adt.env')}`],
  env: { ...process.env, NODE_TLS_REJECT_UNAUTHORIZED: '0' }, stderr: 'ignore',
}));
async function sql(q, rows = 3000) {
  const r = await client.callTool({ name: 'GetSqlQuery', arguments: { sql_query: q, row_number: rows } }, undefined, { timeout: 300000 });
  const t = r.content?.[0]?.text || ''; try { return JSON.parse(t).rows || []; } catch { return []; }
}

const TOKEN = /\b([A-Z][A-Z0-9_]*?)ESSION(\d?)\b/g;
const existsCache = new Map(); const fieldsCache = new Map();
async function existingTables(names) {
  const todo = [...new Set(names)].filter(n => !existsCache.has(n));
  for (let i = 0; i < todo.length; i += 20) {
    const batch = todo.slice(i, i + 20);
    const rows = await sql(`SELECT TABNAME FROM DD02L WHERE AS4LOCAL = 'A' AND TABNAME IN ( ${batch.map(b => `'${b}'`).join(', ')} )`);
    const found = new Set(rows.map(r => r.TABNAME));
    batch.forEach(b => existsCache.set(b, found.has(b)));
  }
  return names.filter(n => existsCache.get(n));
}
async function fields(tab) {
  if (!fieldsCache.has(tab)) {
    const rows = await sql(`SELECT FIELDNAME, PRECFIELD FROM DD03L WHERE TABNAME = '${tab}' AND AS4LOCAL = 'A'`);
    const set = new Set();
    for (const r of rows) {
      if (r.FIELDNAME && !r.FIELDNAME.startsWith('.')) set.add(r.FIELDNAME);
      else if (r.PRECFIELD) (await fields(r.PRECFIELD)).forEach(f => set.add(f));
    }
    fieldsCache.set(tab, set);
  }
  return fieldsCache.get(tab);
}

const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : e.name.endsWith('.md') ? [path.join(d, e.name)] : []);
const files = walk(path.resolve(target));
const stats = { fixed: 0, ambiguous: 0, none: 0 }; const pending = []; const fixedLog = [];

for (const file of files) {
  const lines = fs.readFileSync(file, 'utf8').split('\n');
  if (!lines.some(l => TOKEN.test(l))) continue;
  TOKEN.lastIndex = 0;
  // sentencias SQL (para saber las tablas del FROM/JOIN de cada línea)
  const stmtTables = new Map(); // nº de línea -> tablas
  let start = -1;
  for (let i = 0; i <= lines.length; i++) {
    const l = lines[i] ?? '';
    if (start < 0 && /^\s*SELECT\b/i.test(l)) start = i;
    if (start >= 0 && (i === lines.length || /^\s*$|^\s*```|;\s*$/.test(l) || (i > start && /^\s*SELECT\b/i.test(l)))) {
      const end = /;\s*$/.test(l) ? i : i - 1; const block = lines.slice(start, end + 1).join('\n');
      const tabs = [...block.matchAll(/\b(?:FROM|JOIN)\s+([A-Z_\/][A-Z0-9_\/]*)/gi)].map(m => m[1].toUpperCase());
      for (let k = start; k <= end; k++) stmtTables.set(k, tabs);
      start = /^\s*SELECT\b/i.test(l) && i > start ? i : -1;
    }
  }
  let changed = false;
  for (let i = 0; i < lines.length; i++) {
    if (!/[A-Z]ESSION/.test(lines[i])) continue;
    let ctx = stmtTables.get(i);
    if (!ctx || !ctx.length) {
      const near = lines.slice(Math.max(0, i - 15), i + 16).join(' ');
      ctx = [...new Set([...near.matchAll(/\b([A-Z][A-Z0-9_]{2,15}|\/[A-Z0-9]+\/[A-Z0-9_]+)\b/g)].map(m => m[1]))].filter(t => !/ESSION/.test(t));
    }
    const tabs = await existingTables(ctx);
    lines[i] = await replaceAsync(lines[i], TOKEN, async (tok, prefix, digit) => {
      if (tok === 'SESSION') return tok;                        // palabra real (SESSION_CONTEXT, etc.)
      const cands = new Set();
      for (const t of tabs) for (const f of await fields(t)) if (f.startsWith(prefix) && f.length > prefix.length && (digit ? f.endsWith(digit) : !/\d$/.test(f) || true)) cands.add(f);
      let list = [...cands];
      if (digit) list = list.filter(f => f.endsWith(digit));
      if (list.length === 1) { stats.fixed++; changed = true; if (process.argv.includes('--verbose')) fixedLog.push(`${path.basename(file)}:${i + 1}  ${tok} → ${list[0]}  | ${lines[i].trim().slice(0, 90)}`); return list[0]; }
      if (list.length > 1) stats.ambiguous++; else stats.none++;
      pending.push(`${path.relative(process.cwd(), file)}:${i + 1}  ${tok} → ${list.length ? 'AMBIGUO [' + list.slice(0, 6).join(', ') + ']' : 'SIN CANDIDATO'}  (tablas: ${tabs.slice(0, 5).join(', ') || '—'})`);
      return tok;
    });
  }
  if (changed && apply) fs.writeFileSync(file, lines.join('\n'));
}
await client.close();

async function replaceAsync(str, re, fn) {
  const parts = []; let last = 0; re.lastIndex = 0;
  for (const m of str.matchAll(re)) { parts.push(str.slice(last, m.index), await fn(...m)); last = m.index + m[0].length; }
  parts.push(str.slice(last)); return parts.join('');
}
if (fixedLog.length) console.log('== reconstruidos:\n' + fixedLog.join('\n') + '\n== pendientes:');
console.log(pending.join('\n'));
console.log(`\n${apply ? 'APLICADO' : 'PROPUESTA (sin --apply no se escribe nada)'}: reconstruidos ${stats.fixed} · ambiguos ${stats.ambiguous} · sin candidato ${stats.none}`);
