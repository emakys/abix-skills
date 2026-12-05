#!/usr/bin/env node
// Control de desfase entre la app y lo que el modelo sabe de ABIX.
// Lee del CÓDIGO de la app lo que cambia con cada versión y verifica que esté en:
//   - el bloque administrado (ABIX_COMMANDS_SECTION en src/utils/claudeMdManaged.ts → CLAUDE.md/AGENTS.md),
//   - la skill tooling/abix-studio (SKILL.md + references).
// Qué controla:
//   1. Comandos del chat (detección en chatStore.ts) → bloque + references/01-comandos.md (encabezado "## /x").
//   2. Botones "… ▶" de ChatView.tsx → references de la skill.
//   3. Tipos que valida el Check tras el turno (CHECK_TOOLS de sapMcpService.ts) → bloque + references/02.
//   4. Tipos que despliega el Deploy (MCP_TOOLS de WorkspacesView.tsx) → bloque + references/02;
//      tipos que salta (SKIP_TYPES) → references/03-lo-que-abix-no-hace.md.
// Sale con código 1 si algo falta. Correrlo antes de publicar una versión de la app o de la skill.
//
// Uso: node evals/check-abix-drift.mjs
import fs from 'fs';
import path from 'path';
import { APP, ROOT } from './lib-selection.mjs';

const read = p => fs.readFileSync(p, 'utf8');
const chatStore = read(`${APP}/src/store/chatStore.ts`);
const chatView = read(`${APP}/src/views/ChatView.tsx`);
const mcpService = read(`${APP}/src/services/sapMcpService.ts`);
const wsView = read(`${APP}/src/views/WorkspacesView.tsx`);
const managed = read(`${APP}/src/utils/claudeMdManaged.ts`);
const block = (managed.match(/ABIX_COMMANDS_SECTION = `([\s\S]*?)`;\n/) || [])[1]?.replace(/\\`/g, '`') || '';
const SKILL = path.join(ROOT, 'tooling', 'abix-studio');
const ref = f => read(path.join(SKILL, 'references', f));
const skillAll = [read(path.join(SKILL, 'SKILL.md')), ...fs.readdirSync(path.join(SKILL, 'references')).map(ref)].join('\n');
const refCmd = ref('01-comandos.md'), refBtn = ref('02-botones-y-automatismos.md'), refNo = ref('03-lo-que-abix-no-hace.md');

let problems = 0;
const report = (title, missing, total) => {
  if (missing.length) { problems += missing.length; console.log(`❌ ${title}: falta ${missing.join(' · ')}`); }
  else console.log(`✅ ${title} (${total})`);
};
if (!block) { console.log('❌ No se encontró ABIX_COMMANDS_SECTION en claudeMdManaged.ts'); process.exit(1); }

// 1. Comandos
const detection = chatStore.slice(chatStore.indexOf('// ── Command detection ──'), chatStore.indexOf('const isSpecialCommand'));
const commands = [...new Set([...detection.matchAll(/(?:startsWith\('|\^\\\/)\/?([a-z]+)/g)].map(m => m[1]))];
if (!commands.length) { console.log('❌ No se encontraron comandos en chatStore.ts (¿cambió la detección?)'); process.exit(1); }
const has = (text, cmd) => new RegExp(`(^|[^\\w])/${cmd}\\b`).test(text);
report('Comandos en el bloque', commands.filter(c => !has(block, c)).map(c => '/' + c), commands.length);
report('Comandos en references/01-comandos.md', commands.filter(c => !new RegExp(`^## /${c}\\b`, 'm').test(refCmd)).map(c => '/' + c), commands.length);

// 2. Botones ▶ (texto fijo antes de cualquier {expresión})
const buttons = [...new Set([...chatView.matchAll(/>([^<>{}]+?)(?:\{[^}]*\}[^<>]*?)?\s*▶<\/button>/g)]
  .map(m => m[1].trim()).filter(b => b && b !== 'Enviar'))];
report('Botones ▶ en la skill', buttons.filter(b => !skillAll.includes(b)).map(b => `"${b} ▶"`), buttons.length);

// 3. Tipos del Check tras el turno
const checkTypes = Object.keys(Object.fromEntries([...(mcpService.match(/const CHECK_TOOLS[^{]*\{([\s\S]*?)\};/) || [, ''])[1]
  .matchAll(/([A-Z]{4}):/g)].map(m => [m[1], 1])));
const checkLine = (text, anchor) => { const i = text.indexOf(anchor); return i < 0 ? '' : text.slice(i, i + 400); };
const blockCheck = checkLine(block, 'Check de sintaxis de SAP'), refCheck = checkLine(refBtn, 'Chequea en SAP');
report('Tipos del Check en el bloque', checkTypes.filter(t => !blockCheck.includes(t)), checkTypes.length);
report('Tipos del Check en references/02', checkTypes.filter(t => !refCheck.includes(t)), checkTypes.length);

// 4. Tipos del Deploy y los que salta
const deployTypes = [...(wsView.match(/const MCP_TOOLS[^{]*\{([\s\S]*?)\n\};/) || [, ''])[1].matchAll(/^\s*([A-Z]{4}):/gm)].map(m => m[1]);
const blockTypes = checkLine(block, 'Tipos:'), refTypes = checkLine(refBtn, '- Tipos:');
report('Tipos del Deploy en el bloque', deployTypes.filter(t => !blockTypes.includes(t)), deployTypes.length);
report('Tipos del Deploy en references/02', deployTypes.filter(t => !refTypes.includes(t)), deployTypes.length);
const skipTypes = JSON.parse(((wsView.match(/const SKIP_TYPES = (\[[^\]]*\])/) || [, '[]'])[1]).replace(/'/g, '"'));
const SKIP_NAMES = { DEVC: 'paquete', MSAG: 'MSAG', TRAN: 'TRAN', NROB: 'NROB' };
report('Tipos que el Deploy salta, en references/03', skipTypes.filter(t => !refNo.includes(SKIP_NAMES[t] || t)), skipTypes.length);

console.log(problems ? `\n${problems} desfase(s): actualizar ABIX_COMMANDS_SECTION y/o tooling/abix-studio.` : '\nSin desfases.');
process.exit(problems ? 1 : 0);
