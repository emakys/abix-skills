#!/usr/bin/env node
// A/B de una versión publicada contra el árbol de trabajo, con TODO lo que cambia entre versiones:
//   - selector de skills (src/services/skillSelection.ts de la app),
//   - skills (repo abix-skills),
//   - bloque administrado del CLAUDE.md (src/utils/claudeMdManaged.ts de la app).
// Cada variante corre el CLI de Claude en su propio directorio temporal con su CLAUDE.md (el del repo
// de trabajo con el bloque de esa versión) y su copia plana de las skills instaladas. Así el A/B no se
// contamina con el CLAUDE.md que ABIX ya reescribió en el repo de trabajo.
//
// No reproduce las <system-rule> de chatStore ni <sistema_sap>/<workspace_context>: mide skills + bloque.
//
// Uso: node evals/run-ab.mjs [--cases-file cases-abix.json] [--cases id1,id2] [--base HEAD]
//                            [--app-base HEAD] [--model sonnet] [--runs 1] [--dry]
import { execFileSync, spawn } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
import { loadSelector, skillsTree, ROOT, APP, CATEGORIES } from './lib-selection.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const WORK_REPO = process.env.ABIX_WORK_REPO || 'C:/dev/sap-cockpit';
const CORE_BIN = `${APP}/src-tauri/mcp-bridge/node_modules/@mcp-abap-adt/core/bin/mcp-abap-adt.js`;
const SAP_ENV = path.join(os.homedir(), '.codex', 'sap-adt.env');

const args = Object.fromEntries(process.argv.slice(2).reduce((acc, a, i, all) => {
  if (a.startsWith('--')) acc.push([a.slice(2), all[i + 1] && !all[i + 1].startsWith('--') ? all[i + 1] : true]);
  return acc;
}, []));
const model = String(args.model || 'sonnet');
const runs = Number(args.runs || 1);
const dry = !!args.dry;
const skillsBase = String(args.base || 'HEAD');
const appBase = String(args['app-base'] || 'HEAD');
const casesFile = String(args['cases-file'] || 'cases-abix.json');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'abix-ab-'));

// ── bloque administrado de cada versión de la app ──
async function loadManaged(ref) {
  const src = ref
    ? execFileSync('git', ['show', `${ref}:src/utils/claudeMdManaged.ts`], { cwd: APP, encoding: 'utf8' })
    : fs.readFileSync(`${APP}/src/utils/claudeMdManaged.ts`, 'utf8');
  const dir = fs.mkdtempSync(path.join(tmp, 'md-'));
  fs.writeFileSync(`${dir}/tauriStub.ts`, 'export {};\n');
  fs.writeFileSync(`${dir}/m.ts`, src);
  const esbuild = await import(pathToFileURL(`${APP}/node_modules/esbuild/lib/main.js`).href);
  (esbuild.default || esbuild).buildSync({ entryPoints: [`${dir}/m.ts`], bundle: true, format: 'esm', platform: 'node',
    alias: { '@/services/tauriService': `${dir}/tauriStub.ts` }, outfile: `${dir}/m.mjs`, logLevel: 'error' });
  return import(pathToFileURL(`${dir}/m.mjs`).href);
}

// ── skills: copia plana (nombre → carpeta) de las instaladas en el repo de trabajo (+ abix-studio si existe) ──
const installed = fs.readdirSync(`${WORK_REPO}/.claude/skills`).filter(d => fs.existsSync(`${WORK_REPO}/.claude/skills/${d}/SKILL.md`));
function flatSkills(tree, name) {
  const out = path.join(tmp, `skills-${name}`); fs.mkdirSync(out);
  for (const cat of CATEGORIES) {
    const r = path.join(tree, cat); if (!fs.existsSync(r)) continue;
    for (const s of fs.readdirSync(r)) {
      if (!(installed.includes(s) || s === 'abix-studio')) continue;
      if (!fs.existsSync(path.join(r, s, 'SKILL.md'))) continue;
      fs.cpSync(path.join(r, s), path.join(out, s), { recursive: true });
    }
  }
  return out;
}

async function variant(name, appRef, skillsRef) {
  const SEL = await loadSelector(appRef);
  const MD = await loadManaged(appRef);
  const dir = flatSkills(skillsRef ? skillsTree(skillsRef) : ROOT, name);
  const cwd = path.join(tmp, `cwd-${name}`); fs.mkdirSync(cwd);
  let claudeMd = ''; try { claudeMd = fs.readFileSync(`${WORK_REPO}/CLAUDE.md`, 'utf8'); } catch {}
  fs.writeFileSync(path.join(cwd, 'CLAUDE.md'), MD.upsertManagedBlock(claudeMd || '# Repositorio de trabajo\n'));
  const available = fs.readdirSync(dir);
  const keywords = new Map(available.map(s => { try { return [s, JSON.parse(fs.readFileSync(`${dir}/${s}/plugin.json`, 'utf8')).keywords || []]; } catch { return [s, []]; } }));
  return { name, SEL, dir, cwd, available, meta: { keywords, modules: new Map() } };
}

// Igual que claudeService (primer mensaje): núcleo de cada skill + references relevantes + índice.
function buildContext(V, prompt) {
  const selected = V.SEL.selectRelevantSkills(prompt, undefined, V.available, V.meta);
  if (!selected.length) return { context: '', skills: [] };
  const bodies = selected.map(s => `### Skill: ${s}\n${V.SEL.skillBody(fs.readFileSync(`${V.dir}/${s}/SKILL.md`, 'utf8'))}`);
  const injected = [], indexed = []; let size = 0;
  for (const s of selected) {
    let files = []; try { files = fs.readdirSync(`${V.dir}/${s}/references`).filter(f => f.endsWith('.md')); } catch {}
    for (const f of files) {
      const p = `${V.dir}/${s}/references/${f}`.replace(/\\/g, '/'); const c = fs.readFileSync(p, 'utf8');
      if (size < 12_000 && V.SEL.isReferenceRelevant(f, prompt)) { const t = V.SEL.formatPastedReference(s, f, c, p); injected.push(t); size += t.length; }
      else indexed.push({ skill: s, file: f, title: V.SEL.referenceTitle(c, f), sizeKb: Math.max(1, Math.round(c.length / 1024)) });
    }
  }
  const refs = (injected.length ? '\n\n---\n\n## Skill References (contexto adicional)\n\n' + injected.join('\n\n---\n\n') : '')
    + V.SEL.formatReferencesIndex(indexed, V.dir.replace(/\\/g, '/'));
  const context = ['<system_instructions>', '## SAP Skills cargadas para esta sesión', '',
    `Tienes ${selected.length} SAP Skills activas: ${selected.join(', ')}.`,
    'Estas skills definen tu conocimiento especializado y convenciones para desarrollo SAP.', '',
    'Usa las convenciones, patrones y mejores prácticas definidas en estas skills:', '',
    bodies.join('\n\n---\n\n'), refs, '</system_instructions>', ''].join('\n');
  return { context, skills: selected };
}

const codeOf = t => [...t.matchAll(/```[^\n]*\n([\s\S]*?)```/g)].map(m => m[1]).join('\n');
function grade(text, checks, skills) {
  return checks.map(c => {
    if (c.must) return { desc: c.desc, ok: new RegExp(c.must, 'i').test(text) };
    if (c.mustNot) return { desc: c.desc, ok: !new RegExp(c.mustNot, 'i').test(text) };
    if (c.codeMust || c.codeMustNot) { const code = codeOf(text);
      return { desc: c.desc, ok: code.length > 0 && (c.codeMust ? new RegExp(c.codeMust, 'i').test(code) : !new RegExp(c.codeMustNot, 'i').test(code)) }; }
    if (c.skillsNot) { const hit = skills.filter(k => c.skillsNot.includes(k)); return { desc: c.desc + (hit.length ? ` (cargó: ${hit.join(', ')})` : ''), ok: !hit.length }; }
    if (c.skillsMust) { const miss = c.skillsMust.filter(k => !skills.includes(k)); return { desc: c.desc + (miss.length ? ` (faltó: ${miss.join(', ')})` : ''), ok: !miss.length }; }
    return { desc: c.desc, ok: false };
  });
}

const mcpFile = path.join(tmp, 'mcp.json');
fs.writeFileSync(mcpFile, JSON.stringify({ mcpServers: { 'sap-adt': { command: process.execPath,
  args: [CORE_BIN, '--exposition=readonly', `--env-path=${SAP_ENV}`],
  env: { NODE_TLS_REJECT_UNAUTHORIZED: '0', ABIX_AUTH_HONOR_MARKER: '1' } } } }));

function runClaude(prompt, cwd, noSap) {
  return new Promise(resolve => {
    const started = Date.now();
    const child = spawn(process.platform === 'win32' ? 'claude.cmd' : 'claude', [
      '-p', '--output-format', 'stream-json', '--verbose', '--model', model,
      ...(noSap ? ['--strict-mcp-config'] : ['--mcp-config', mcpFile, '--strict-mcp-config']),
      '--tools', 'Read,Grep,Glob', '--allowedTools', 'mcp__sap-adt', 'Read', 'Grep', 'Glob',
      '--dangerously-skip-permissions',
    ], { cwd, shell: process.platform === 'win32', env: { ...process.env, MCP_TIMEOUT: '60000', MAX_MCP_OUTPUT_TOKENS: '50000' } });
    let out = '', err = '';
    child.stdout.on('data', d => out += d); child.stderr.on('data', d => err += d);
    child.on('close', () => {
      const texts = [], tools = []; let final = null;
      for (const line of out.split(/\r?\n/)) {
        let ev; try { ev = JSON.parse(line); } catch { continue; }
        if (ev.type === 'assistant') for (const b of ev.message?.content || []) {
          if (b.type === 'text' && b.text) texts.push(b.text);
          if (b.type === 'tool_use') tools.push(b.name === 'Read' ? `Read:${path.basename(String(b.input?.file_path || ''))}` : b.name);
        }
        if (ev.type === 'result') final = ev;
      }
      const secs = Math.round((Date.now() - started) / 1000);
      if (!final) return resolve({ text: texts.join('\n\n'), tools, cost: 0, turns: 0, secs, error: (err || out).slice(0, 500) });
      resolve({ text: texts.join('\n\n'), tools, cost: final.total_cost_usd || 0, turns: final.num_turns || 0, secs, error: final.is_error ? (final.result || 'error') : null });
    });
    child.stdin.end(prompt);
  });
}

const V = [await variant('base', appBase, skillsBase), await variant('nuevo', undefined, undefined)];
const all = JSON.parse(fs.readFileSync(path.join(HERE, casesFile), 'utf8'));
const wanted = args.cases ? String(args.cases).split(',') : null;
const cases = all.cases.filter(c => !wanted || wanted.includes(c.id));
const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
const outDir = path.join(HERE, 'results', `${stamp}-ab`);
if (!dry) fs.mkdirSync(outDir, { recursive: true });
console.log(`base = app ${appBase} + skills ${skillsBase} · nuevo = árbol de trabajo · modelo ${model}`);
for (const v of V) console.log(`  ${v.name}: ${v.available.length} skills (${v.available.join(', ')}) · CLAUDE.md ${fs.statSync(path.join(v.cwd, 'CLAUDE.md')).size} bytes`);

const results = [];
for (const c of cases) for (const v of V) for (let r = 0; r < runs; r++) {
  const { context, skills } = buildContext(v, c.prompt);
  if (dry) { console.log(`${c.id.padEnd(20)} ${v.name.padEnd(5)} skills: ${skills.join(', ') || '(ninguna)'} | ${context.length} car.`); continue; }
  process.stdout.write(`${c.id.padEnd(20)} ${v.name.padEnd(5)} … `);
  const res = await runClaude(context + c.prompt, v.cwd, !!c.noSap);
  const checks = res.error ? c.checks.map(k => ({ desc: k.desc, ok: false })) : grade(res.text, c.checks, skills);
  const score = checks.filter(k => k.ok).length / checks.length;
  results.push({ id: c.id, grupo: c.grupo, tema: c.tema, variant: v.name, run: r, skills, score, checks, ...res });
  console.log(`${Math.round(score * 100)}%  (${res.turns} turnos, ${res.secs}s, US$${res.cost.toFixed(3)})${res.error ? '  ERROR: ' + String(res.error).slice(0, 120) : ''}`);
  fs.writeFileSync(path.join(outDir, 'results.json'), JSON.stringify({ model, appBase, skillsBase, results }, null, 2));
}
if (dry) process.exit(0);

const avg = xs => xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0;
const pct = (id, v) => `${Math.round(avg(results.filter(x => x.id === id && x.variant === v).map(x => x.score)) * 100)}%`;
const lines = [`# A/B ABIX — ${stamp}`, '', `Modelo: ${model} · base = app ${appBase} + skills ${skillsBase} · nuevo = árbol de trabajo`, '',
  '| Caso | Grupo | base | nuevo |', '|---|---|---|---|',
  ...cases.map(c => `| ${c.id} | ${c.grupo} | ${pct(c.id, 'base')} | ${pct(c.id, 'nuevo')} |`)];
for (const g of [...new Set(cases.map(c => c.grupo))]) lines.push(`| **Promedio ${g}** | | **${Math.round(avg(results.filter(x => x.grupo === g && x.variant === 'base').map(x => x.score)) * 100)}%** | **${Math.round(avg(results.filter(x => x.grupo === g && x.variant === 'nuevo').map(x => x.score)) * 100)}%** |`);
lines.push(`| Costo | | US$${results.filter(x => x.variant === 'base').reduce((a, x) => a + x.cost, 0).toFixed(2)} | US$${results.filter(x => x.variant === 'nuevo').reduce((a, x) => a + x.cost, 0).toFixed(2)} |`, '', '## Detalle', '');
for (const x of results) lines.push(`- **${x.id}** [${x.variant}] ${Math.round(x.score * 100)}% — ${x.checks.map(k => `${k.ok ? '✅' : '❌'} ${k.desc}`).join(' · ')} — skills: ${x.skills.join(', ') || '(ninguna)'} — tools: ${x.tools.join(', ') || '—'}`);
fs.writeFileSync(path.join(outDir, 'summary.md'), lines.join('\n') + '\n');
console.log('\n' + lines.slice(4).filter(l => l.startsWith('|')).join('\n') + `\n\nDetalle: ${outDir}`);
