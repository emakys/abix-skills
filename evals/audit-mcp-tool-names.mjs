#!/usr/bin/env node
// Audita que toda tool MCP de SAP que nombran las skills exista de verdad en el MCP de ABIX.
// Pasó en nov-2026: sap-mcp-tools citaba ~25 tools inexistentes (WhereUsed, GetDumps,
// PublishServiceBinding…) y llevaba al modelo a llamar tools que no hay.
//
// Lista real = tools/list de @mcp-abap-adt/core con exposición `readonly` ∪ `readonly,high`
// (necesita la conexión activa de ABIX en ~/.codex/sap-adt.env; solo lectura).
// Uso: node evals/audit-mcp-tool-names.mjs [carpeta-de-skills]   (default: la raíz de este repo)
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(process.argv[2] || path.join(HERE, '..'));
const ABIX_APP = process.env.ABIX_APP || 'C:/sap-cockpit';
const NM = `${ABIX_APP}/src-tauri/mcp-bridge/node_modules`;
const { Client } = await import(pathToFileURL(`${NM}/@modelcontextprotocol/sdk/dist/esm/client/index.js`).href);
const { StdioClientTransport } = await import(pathToFileURL(`${NM}/@modelcontextprotocol/sdk/dist/esm/client/stdio.js`).href);

const real = new Set();
for (const exposition of ['readonly', 'readonly,high']) {
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: [`${NM}/@mcp-abap-adt/core/bin/mcp-abap-adt.js`, `--exposition=${exposition}`, `--env-path=${path.join(os.homedir(), '.codex', 'sap-adt.env')}`],
    env: { ...process.env, NODE_TLS_REJECT_UNAUTHORIZED: '0' }, stderr: 'ignore',
  });
  const client = new Client({ name: 'abix-audit', version: '1.0.0' });
  await client.connect(transport);
  (await client.listTools()).tools.forEach(t => real.add(t.name));
  await client.close();
}

// Nombres con pinta de tool del MCP: entre backticks o seguidos de "(".
const PREFIX = /^(Get|Read|Create|Update|Delete|Check|Run|Runtime|Search|Where|Activate|Lock|Unlock|List|Validate|Publish)[A-Z]/;
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e =>
  e.name === 'node_modules' || e.name.startsWith('.') || e.name === 'abix-fuente' || e.name === 'evals' ? []
    : e.isDirectory() ? walk(path.join(d, e.name)) : e.name.endsWith('.md') ? [path.join(d, e.name)] : []);

let bad = 0;
for (const file of walk(ROOT)) {
  const txt = fs.readFileSync(file, 'utf8');
  const names = new Set([...txt.matchAll(/`([A-Z][A-Za-z0-9]+)(?:\(|`)/g), ...txt.matchAll(/(?:^|\s)([A-Z][a-z]+[A-Z][A-Za-z0-9]+)\(/gm)]
    .map(m => m[1]).filter(n => PREFIX.test(n)));
  const missing = [...names].filter(n => !real.has(n));
  if (missing.length) { bad += missing.length; console.log(`${path.relative(ROOT, file)} → ${missing.join(', ')}`); }
}
console.log(`\nTools reales: ${real.size} · nombres inexistentes encontrados: ${bad}`);
console.log('Ojo: un nombre con prefijo de tool puede ser una clase/método ABAP legítimo — revisar a mano antes de corregir.');
process.exit(bad ? 1 : 0);
