#!/usr/bin/env node
// Banco de pruebas de las skills SAP de ABIX.
//
// Corre cada caso de cases.json con el CLI de Claude, inyectando las skills igual que ABIX
// (mismo bloque <system_instructions>), con el MCP de SAP en solo lectura (exposición
// `readonly`, la del chat en modo REPO) y la conexión activa de ABIX (~/.codex/sap-adt.env).
// Califica cada respuesta con los checks del caso (regex / largo de línea) y deja el detalle
// en evals/results/<fecha>/.
//
// Variantes:
//   antes  → selección de skills y corte de 8000 caracteres como estaban hasta nov-2026,
//            con sap-abap / sap-clean-core tal como están en HEAD del repo de skills.
//   ahora  → selección nueva (C:\sap-cockpit\src\services\skillSelection.ts) y las skills
//            de la instalación de desarrollo.
//   sin    → sin skills (línea base del modelo).
//
// Uso:
//   node evals/run-evals.mjs [--variants antes,ahora] [--cases id1,id2] [--model sonnet]
//                            [--runs 1] [--dry]
//   --dry  arma los prompts y muestra qué skills irían en cada variante, sin llamar al modelo.
import { execFileSync, spawn } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SKILLS_REPO = path.resolve(HERE, '..');
const ABIX_APP = process.env.ABIX_APP || 'C:/sap-cockpit';
const WORK_REPO = process.env.ABIX_WORK_REPO || 'C:/dev/sap-cockpit';
const SKILLS_DIR = process.env.ABIX_SKILLS_DIR || `${WORK_REPO}/.claude/skills`;
const CORE_BIN = `${ABIX_APP}/src-tauri/mcp-bridge/node_modules/@mcp-abap-adt/core/bin/mcp-abap-adt.js`;
const SAP_ENV = path.join(os.homedir(), '.codex', 'sap-adt.env');

const args = Object.fromEntries(process.argv.slice(2).reduce((acc, a, i, all) => {
  if (a.startsWith('--')) acc.push([a.slice(2), all[i + 1] && !all[i + 1].startsWith('--') ? all[i + 1] : true]);
  return acc;
}, []));
const variants = String(args.variants || 'antes,ahora').split(',');
const model = String(args.model || 'sonnet');
const runs = Number(args.runs || 1);
const dry = !!args.dry;

// ── selección nueva: se compila el módulo real de ABIX ──
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'abix-evals-'));
fs.writeFileSync(`${tmp}/settingsStub.ts`, "export const useSettingsStore = { getState: () => ({ chatPhase: 'normal' }) };\n");
const esbuild = await import(pathToFileURL(`${ABIX_APP}/node_modules/esbuild/lib/main.js`).href);
(esbuild.default || esbuild).buildSync({
  entryPoints: [`${ABIX_APP}/src/services/skillSelection.ts`], bundle: true, format: 'esm', platform: 'node',
  alias: { '@/store/settingsStore': `${tmp}/settingsStub.ts` }, outfile: `${tmp}/skillSelection.mjs`, logLevel: 'warning',
});
const NEW = await import(pathToFileURL(`${tmp}/skillSelection.mjs`).href);

// ── selección vieja (claudeService.ts hasta nov-2026), reproducida tal cual ──
const OLD_TRIGGERS = {
  'sap-abap': [], 'sap-abap-cds': ['cds', 'vista', 'view', 'annotation', 'ddls', 'entity', 'association', 'data model', 'projection', 'define root'],
  'sap-fiori-tools': ['fiori', 'ui5', 'sapui5', 'launchpad', 'tile', 'elements', 'list report', 'object page', 'manifest'],
  'sap-sqlscript': ['amdp', 'procedure', 'table function', 'sqlscript', 'push-down', 'hana sql', 'window function'],
  'sap-cap-capire': ['cap ', 'capire', 'node.js', 'service.cds', 'srv/', '@sap/cds'],
  'sap-api-style': ['api', 'odata', 'rest', 'openapi', 'service binding', 'srvb', 'swagger'],
  'sap-btp-best-practices': ['btp', 'cloud foundry', 'subaccount', 'kyma'],
  'sap-btp-connectivity': ['cloud connector', 'destination', 'oauth', 'connectivity', 'principal propagation'],
  'sap-datasphere': ['datasphere', 'data warehouse', 'analytic model', 'dwc'],
  'sap-hana-cli': ['hana', 'hdi', 'container', 'sql console', 'cockpit hana'],
  'sap-ai-core': ['ai core', 'genai', 'orchestration', 'machine learning', 'llm'],
  'sap-clean-core': ['clean core', 'abap cloud', 'released api', 'api liberada', 'extensibilidad', 'extensibility', 'nivel a', 'nivel b', 'nivel c', 'nivel d', 'tier 1', 'tier 2', 'tier 3', 'cloud readiness', 'upgrade', 'wrapper', 'noapi', 'cloudification', 'atc', 'sycm', 'simplification'],
};
const OLD_GENERIC = new Set(['sap', 'cloud', 'btp', 'java', 'javascript', 'typescript', 'sql', 'tools', 'development', 'productivity', 'automation']);
function oldSelect(prompt, available, keywords) {
  const p = prompt.toLowerCase(), sel = new Set(['sap-abap']);
  for (const [s, t] of Object.entries(OLD_TRIGGERS)) if (t.length && available.includes(s) && t.some(k => p.includes(k))) sel.add(s);
  for (const s of available) { if (sel.has(s)) continue; if ((keywords.get(s) || []).some(k => !OLD_GENERIC.has(k.toLowerCase()) && p.includes(k.toLowerCase()))) sel.add(s); }
  return [...sel].filter(s => available.includes(s));
}
const oldRefRelevant = (f, p) => f.replace('.md', '').toLowerCase().split('-').filter(w => w.length >= 3).some(k => p.toLowerCase().includes(k));

// ── skills disponibles ──
const available = fs.readdirSync(SKILLS_DIR).filter(d => fs.existsSync(`${SKILLS_DIR}/${d}/SKILL.md`));
const keywords = new Map(); const moduleMap = new Map();
for (const s of available) { try { const fm = fs.readFileSync(`${SKILLS_DIR}/${s}/SKILL.md`, 'utf8').match(/^module:\s*(\S+)/m); if (fm) moduleMap.set(s, fm[1].toUpperCase()); } catch {} try { keywords.set(s, JSON.parse(fs.readFileSync(`${SKILLS_DIR}/${s}/plugin.json`, 'utf8')).keywords || []); } catch { /* sin plugin.json */ } }
const refFiles = s => { try { return fs.readdirSync(`${SKILLS_DIR}/${s}/references`).filter(f => f.endsWith('.md')); } catch { return []; } };
// "antes": las skills tocadas en esta mejora se leen de HEAD del repo de skills.
const HEAD_PATHS = { 'sap-abap': 'core/sap-abap/SKILL.md', 'sap-clean-core': 'tooling/sap-clean-core/SKILL.md', 'sap-fi-accounting': 'functional/sap-fi-accounting/SKILL.md' };
function skillSource(name, variant) {
  if (variant === 'antes' && HEAD_PATHS[name]) {
    try { return execFileSync('git', ['-C', SKILLS_REPO, 'show', `HEAD:${HEAD_PATHS[name]}`], { encoding: 'utf8' }); } catch { /* cae a la instalada */ }
  }
  return fs.readFileSync(`${SKILLS_DIR}/${name}/SKILL.md`, 'utf8');
}

function buildContext(prompt, variant, module) {
  if (variant === 'sin' || variant === 'nativo') return { context: '', skills: [] };
  const selected = variant === 'antes'
    ? [...new Set([...oldSelect(prompt, available, keywords), ...(module === 'FI' && available.includes('sap-fi-accounting') ? ['sap-fi-accounting'] : [])])]
    : NEW.selectRelevantSkills(prompt, module, available, { keywords, modules: moduleMap });
  const bodies = selected.map(s => {
    const raw = skillSource(s, variant);
    const body = variant === 'antes' ? raw.replace(/^---[\s\S]*?---\s*/, '').substring(0, 8000) : NEW.skillBody(raw);
    return `### Skill: ${s}\n${body}`;
  });
  let refs = []; let refsContext = '';
  if (variant === 'ahora') {
    // Híbrido (ABIX desde dic-2026): las relevantes se pegan (tope 12 KB), el resto va a un índice.
    const injected = []; const indexed = []; let size = 0;
    for (const s of selected) for (const f of refFiles(s)) {
      const c = fs.readFileSync(`${SKILLS_DIR}/${s}/references/${f}`, 'utf8');
      if (size < 12_000 && NEW.isReferenceRelevant(f, prompt)) {
        // Igual que ABIX: con formatPastedReference (dic-2026) una reference cortada dice dónde está completa.
        const t = NEW.formatPastedReference
          ? NEW.formatPastedReference(s, f, c, `${SKILLS_DIR.replace(/\\/g, '/')}/${s}/references/${f}`)
          : `### Reference: ${s}/${f}\n${c.replace(/^---[\s\S]*?---\s*/, '').substring(0, 4000)}`;
        injected.push(t); size += t.length; continue;
      }
      indexed.push({ skill: s, file: f, title: NEW.referenceTitle(c, f), sizeKb: Math.max(1, Math.round(c.length / 1024)) });
    }
    refs = [...injected, ...indexed];
    refsContext = (injected.length ? '\n\n---\n\n## Skill References (contexto adicional)\n\n' + injected.join('\n\n---\n\n') : '')
      + NEW.formatReferencesIndex(indexed, SKILLS_DIR.replace(/\\/g, '/'));
  } else {
    // antes / refs: se pegan hasta 12 KB de references elegidas por el nombre del archivo.
    let size = 0;
    for (const s of selected) for (const f of refFiles(s)) {
      if (size >= 12_000) break;
      if (variant === 'antes' && s === 'sap-fi-accounting') continue;
      const relevant = variant === 'antes' ? oldRefRelevant(f, prompt) : NEW.isReferenceRelevant(f, prompt);
      if (!relevant) continue;
      const t = fs.readFileSync(`${SKILLS_DIR}/${s}/references/${f}`, 'utf8').replace(/^---[\s\S]*?---\s*/, '').substring(0, 4000);
      refs.push(`### Reference: ${s}/${f}\n${t}`); size += t.length;
    }
    refsContext = refs.length ? '\n\n---\n\n## Skill References (contexto adicional)\n\n' + refs.join('\n\n---\n\n') : '';
  }
  const context = [
    '<system_instructions>', '## SAP Skills cargadas para esta sesión', '',
    `Tienes ${selected.length} SAP Skills activas: ${selected.join(', ')}.`,
    'Estas skills definen tu conocimiento especializado y convenciones para desarrollo SAP.',
    '', 'Usa las convenciones, patrones y mejores prácticas definidas en estas skills:', '',
    bodies.join('\n\n---\n\n'), refsContext, '</system_instructions>', '',
  ].join('\n');
  return { context, skills: selected, refs: refs.length };
}

function grade(text, checks, ctx = {}) {
  return checks.map(c => {
    if (c.must) return { desc: c.desc, ok: new RegExp(c.must, 'i').test(text) };
    if (c.mustNot) return { desc: c.desc, ok: !new RegExp(c.mustNot, 'i').test(text) };
    if (c.codeMust || c.codeMustNot) {
      // solo bloques de código: explicar un error ("no uses HKONT") no debe contar como usarlo
      const code = [...text.matchAll(/```[^\n]*\n([\s\S]*?)```/g)].map(m => m[1]).join('\n');
      return { desc: c.desc, ok: code.length > 0 && (c.codeMust ? new RegExp(c.codeMust, 'i').test(code) : !new RegExp(c.codeMustNot, 'i').test(code)) }; }
    if (c.skillsNot) { const hit = (ctx.skills || []).filter(k => c.skillsNot.includes(k)); return { desc: c.desc + (hit.length ? ` (cargó: ${hit.join(', ')})` : ''), ok: hit.length === 0 }; }
    if (c.skillsMust) { const miss = c.skillsMust.filter(k => !(ctx.skills || []).includes(k)); return { desc: c.desc + (miss.length ? ` (faltó: ${miss.join(', ')})` : ''), ok: miss.length === 0 }; }
    if (c.maxCodeLine) {
      const code = [...text.matchAll(/```[^\n]*\n([\s\S]*?)```/g)].map(m => m[1]).join('\n');
      const longest = Math.max(0, ...code.split('\n').map(l => l.length));
      return { desc: `${c.desc} (máx ${longest})`, ok: code.length > 0 && longest <= c.maxCodeLine };
    }
    return { desc: c.desc, ok: false };
  });
}

const mcpConfig = JSON.stringify({ mcpServers: { 'sap-adt': {
  command: process.execPath,
  args: [CORE_BIN, '--exposition=readonly', `--env-path=${SAP_ENV}`],
  env: { NODE_TLS_REJECT_UNAUTHORIZED: '0', ABIX_AUTH_HONOR_MARKER: '1' },
} } });
const mcpFile = `${tmp}/mcp.json`; fs.writeFileSync(mcpFile, mcpConfig);

function runClaude(fullPrompt, variant, noSap = false) {
  const nativeTools = variant === 'nativo' ? ',Skill' : '';
  return new Promise((resolve) => {
    const started = Date.now();
    const child = spawn(process.platform === 'win32' ? 'claude.cmd' : 'claude', [
      '-p', '--output-format', 'stream-json', '--verbose', '--model', model,
      ...(noSap ? ['--strict-mcp-config'] : ['--mcp-config', mcpFile, '--strict-mcp-config']),
      '--tools', 'Read,Grep,Glob' + nativeTools, '--allowedTools', 'mcp__sap-adt', 'Read', 'Grep', 'Glob', ...(nativeTools ? ['Skill'] : []),
      '--dangerously-skip-permissions',
    ], { cwd: WORK_REPO, shell: process.platform === 'win32', env: { ...process.env, MCP_TIMEOUT: '60000', MAX_MCP_OUTPUT_TOKENS: '50000' } });
    let out = '', err = '';
    child.stdout.on('data', d => out += d); child.stderr.on('data', d => err += d);
    child.on('close', () => {
      // Todo el texto que ve el usuario en ABIX: los bloques de texto de cada turno del asistente.
      const texts = []; let final = null; const tools = [];
      for (const line of out.split(/\r?\n/)) {
        if (!line.trim()) continue;
        let ev; try { ev = JSON.parse(line); } catch { continue; }
        if (ev.type === 'assistant') for (const b of ev.message?.content || []) {
          if (b.type === 'text' && b.text) texts.push(b.text);
          if (b.type === 'tool_use') tools.push(b.name === 'Skill' ? `Skill:${b.input?.skill || b.input?.command || '?'}` : b.name);
        }
        if (ev.type === 'result') final = ev;
      }
      const secs = Math.round((Date.now() - started) / 1000);
      if (!final) return resolve({ text: texts.join('\n\n'), tools, cost: 0, turns: 0, secs, error: (err || out).slice(0, 500) });
      resolve({ text: texts.join('\n\n'), tools, cost: final.total_cost_usd || 0, turns: final.num_turns || 0, secs, error: final.is_error ? (final.result || 'error') : null });
    });
    child.stdin.end(fullPrompt);
  });
}

const all = JSON.parse(fs.readFileSync(`${HERE}/cases.json`, 'utf8'));
const wanted = args.cases ? String(args.cases).split(',') : null;
const cases = all.cases.filter(c => !wanted || wanted.includes(c.id));
const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
const outDir = `${HERE}/results/${stamp}`;
if (!dry) fs.mkdirSync(outDir, { recursive: true });

const results = [];
for (const c of cases) for (const v of variants) for (let r = 0; r < runs; r++) {
  const { context, skills, refs } = buildContext(c.prompt, v, c.module);
  if (dry) { console.log(`${c.id.padEnd(26)} ${v.padEnd(6)} skills: ${skills.join(', ')} | refs: ${refs ?? 0} | ${context.length} car.`); continue; }
  process.stdout.write(`${c.id.padEnd(26)} ${v.padEnd(6)} … `);
  const res = await runClaude(context + c.prompt, v, !!c.noSap);
  const checks = res.error ? c.checks.map(k => ({ desc: k.desc, ok: false })) : grade(res.text, c.checks, { skills });
  const score = checks.filter(k => k.ok).length / checks.length;
  const invoked = (res.tools || []).filter(t => t.startsWith('Skill:')).map(t => t.slice(6));
  results.push({ id: c.id, tema: c.tema, variant: v, run: r, skills: v === 'nativo' ? invoked : skills, score, checks, ...res });
  console.log(`${Math.round(score * 100)}%${v === 'nativo' ? '  invocó: [' + invoked.join(', ') + ']' : ''}  (${res.turns} turnos, ${res.secs}s, US$${res.cost.toFixed(3)})${res.error ? '  ERROR: ' + res.error.slice(0, 120) : ''}`);
  fs.writeFileSync(`${outDir}/results.json`, JSON.stringify({ model, variants, verifiedOn: all.verifiedOn, results }, null, 2));
}
if (dry) process.exit(0);

// ── resumen ──
const avg = xs => xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0;
const lines = [`# Banco de pruebas de skills — ${stamp}`, '', `Modelo: ${model} · Sistema: ${all.verifiedOn}`, '',
  `| Caso | ${variants.join(' | ')} |`, `|---|${variants.map(() => '---').join('|')}|`];
for (const c of cases) lines.push(`| ${c.id} | ${variants.map(v => `${Math.round(avg(results.filter(x => x.id === c.id && x.variant === v).map(x => x.score)) * 100)}%`).join(' | ')} |`);
lines.push(`| **Promedio** | ${variants.map(v => `**${Math.round(avg(results.filter(x => x.variant === v).map(x => x.score)) * 100)}%**`).join(' | ')} |`);
lines.push(`| Costo total | ${variants.map(v => `US$${results.filter(x => x.variant === v).reduce((a, x) => a + x.cost, 0).toFixed(2)}`).join(' | ')} |`, '');
lines.push('## Detalle de checks', '');
for (const x of results) lines.push(`- **${x.id}** [${x.variant}] ${Math.round(x.score * 100)}% — ${x.checks.map(k => `${k.ok ? '✅' : '❌'} ${k.desc}`).join(' · ')} — skills: ${x.skills.join(', ') || '(ninguna)'}`);
fs.writeFileSync(`${outDir}/summary.md`, lines.join('\n') + '\n');
console.log('\n' + lines.slice(4, 6 + cases.length + 2).join('\n'));
console.log(`\nDetalle: ${outDir}`);
