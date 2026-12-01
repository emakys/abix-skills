#!/usr/bin/env node
// Genera tooling/sap-mcp-tools/references/01-readonly-tools.md desde el tools/list REAL de la
// exposición `readonly` (la única que tiene el modelo en ABIX: Deploy Mode fijo en REPO).
// Re-ejecutar si se actualiza @mcp-abap-adt/core. Necesita la conexión activa (~/.codex/sap-adt.env).
//
// Uso: node evals/gen-mcp-readonly-reference.mjs
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const NM = `${process.env.ABIX_APP || 'C:/sap-cockpit'}/src-tauri/mcp-bridge/node_modules`;
const { Client } = await import(pathToFileURL(`${NM}/@modelcontextprotocol/sdk/dist/esm/client/index.js`).href);
const { StdioClientTransport } = await import(pathToFileURL(`${NM}/@modelcontextprotocol/sdk/dist/esm/client/stdio.js`).href);
const pkg = JSON.parse(fs.readFileSync(`${NM}/@mcp-abap-adt/core/package.json`, 'utf8'));
const c = new Client({ name: 'gen-ref', version: '1' });
await c.connect(new StdioClientTransport({
  command: process.execPath,
  args: [`${NM}/@mcp-abap-adt/core/bin/mcp-abap-adt.js`, '--exposition=readonly', `--env-path=${path.join(os.homedir(), '.codex', 'sap-adt.env')}`],
  env: { ...process.env, NODE_TLS_REJECT_UNAUTHORIZED: '0' }, stderr: 'ignore',
}));
const { tools } = await c.listTools();
await c.close();

// Notas verificadas por ABIX (nov-2026, S/4HANA 2023 y ECC SAP_BASIS 7.50).
const NOTES = {
  GetSqlQuery: 'Una sola línea de ≤200 caracteres con los valores ya puestos; alias `A~CAMPO`.',
  GetWhereUsed: 'En ECC 7.50 falla ("Error while converting object references"): usar SQL sobre `WBCROSSGT`.',
  GetEnhancements: 'En ECC 7.50 falla ("No suitable resource found").',
  GetTransaction: 'Responde "Not implemented" en S/4HANA y en ECC: usar SQL sobre `TSTC`.',
  ReadProgram: 'Solo programas principales; un include se lee con `GetInclude`.',
  RuntimeListFeeds: 'Dumps (ST22): `feed_type: "dumps"`. No existe `RuntimeListDumps`.',
  RuntimeGetDumpById: 'El id que da `RuntimeListFeeds` es una ruta: pasar solo el último segmento.',
  RuntimeAnalyzeProfilerTrace: 'Corta la conexión en trazas reales: usar `RuntimeGetProfilerTraceData` con `view: "db_accesses"`.',
  RuntimeGetProfilerTraceData: 'Usar `view: "db_accesses"`; la vista `hitlist` corta la conexión.',
  RuntimeRunClass: 'EJECUTA código en SAP: solo si el usuario lo pide. Devuelve `success: true` aunque falle: el resultado está en el `output`.',
  RuntimeRunProgram: 'EJECUTA código en SAP: solo si el usuario lo pide.',
  RuntimeRunClassWithProfiling: 'Obsoleta y EJECUTA código: para perfilar, el comando /trace (el usuario captura en SAT).',
  RuntimeRunProgramWithProfiling: 'Obsoleta y EJECUTA código: para perfilar, el comando /trace (el usuario captura en SAT).',
  RuntimeCreateProfilerTraceParameters: 'Parte del perfilado por ejecución: preferir el comando /trace.',
  GetAbapSemanticAnalysis: 'Analiza el código que se le pasa (símbolos, tipos); NO es la revisión de sintaxis del servidor.',
  SearchSource: 'Solo on-premise.',
};
const GROUPS = [
  ['Lectura de objetos (`Read*`: la fuente viene en `source_code`)', t => /^Read/.test(t)],
  ['Búsqueda y navegación del repositorio', t => /^(Search|Get(Object|Package|Includes|Structures|Node|Virtual|AdtTypes)|DescribeByList|ListFunction)/.test(t)],
  ['Datos y diccionario', t => /^(GetSqlQuery|GetTableContents|GetTypeInfo|GetInclude)$/.test(t)],
  ['Uso, ampliaciones, transacciones, transportes y versiones', t => /^(GetWhereUsed|GetEnhancement|GetTransaction|GetTransport|ListTransports|GetObjectVersion|GetInactiveObjects)/.test(t)],
  ['Runtime: dumps, logs, profiler y ejecución', t => /^Runtime/.test(t)],
  ['Análisis de código y sesión', t => true],
];
const rows = tools.map(t => {
  const props = t.inputSchema?.properties || {};
  const req = t.inputSchema?.required || [];
  return { name: t.name, req, opt: Object.keys(props).filter(k => !req.includes(k)) };
}).sort((a, b) => a.name.localeCompare(b.name));
const used = new Set();
const sections = [];
for (const [title, test] of GROUPS) {
  const g = rows.filter(r => !used.has(r.name) && test(r.name));
  g.forEach(r => used.add(r.name));
  if (!g.length) continue;
  const optShort = r => (r.opt.length > 4 ? [...r.opt.slice(0, 4), '…'] : r.opt).join(', ');
  sections.push(`## ${title}`, '', '| Tool | Obligatorios | Opcionales | Nota ABIX |', '|---|---|---|---|',
    ...g.map(r => `| \`${r.name}\` | ${r.req.map(x => `\`${x}\``).join(', ') || '—'} | ${optShort(r) || '—'} | ${NOTES[r.name] || ''} |`), '');
}
const md = [
  `# Tools MCP de la exposición readonly (${rows.length}) — @mcp-abap-adt/core ${pkg.version}`,
  '',
  '<!-- Generado por evals/gen-mcp-readonly-reference.mjs desde el tools/list real. No editar a mano: re-ejecutar. -->',
  '',
  `Son las únicas tools que tiene el modelo en ABIX (Deploy Mode fijo en REPO → \`--exposition=readonly\`).`,
  'Nombre completo: Claude Code `mcp__sap-adt__<Tool>`; Codex `mcp__sap_adt__<Tool>`.',
  '',
  ...sections,
].join('\n');
const out = path.join(ROOT, 'tooling/sap-mcp-tools/references/01-readonly-tools.md');
fs.writeFileSync(out, md);
console.log(`${out}: ${rows.length} tools, ${md.split('\n').length} líneas`);
