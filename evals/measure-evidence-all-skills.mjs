#!/usr/bin/env node
// ¿Se puede extender la selección de skills por EVIDENCIA de trabajo (hoy solo sap-abap / sap-abap-cds) a
// TODAS las skills? Medido sobre los transcripts del CLI de Claude (~/.claude/projects/<repo>/*.jsonl), que —a
// diferencia del historial del chat— guardan los ARGUMENTOS de cada tool (SQL, nombres de objeto, código
// escrito) y las skills que ABIX inyectó de verdad en cada turno (`### Skill: x`).
//
// "Hizo falta" la skill X en un turno = el modelo hizo en ESE turno trabajo del tipo de X:
//   técnicas   → leyó/escribió archivos del tipo o usó tools MCP de fuente del tipo
//   tooling/ui → archivos propios (.sfpf.*, .brf.*, .view.xml…), código con sus APIs (FP_JOB_OPEN, CL_FDT_…),
//                tablas propias (FDT_*, FPLAYOUT…) o tools propias (GetEnhancement*)
//   funcional  → consultó por SQL / GetTable* tablas del módulo, o escribió código que las usa o llama BAPIs
//                del módulo (BAPI_ACC_* → FI…)
//   cualquiera → leyó archivos de la skill (.claude/skills/X/...) — el modelo fue a buscarla
// Las skills sin evidencia observable (abix-studio, mcp-tools, api-style, data, la mayoría de btp, ai) se
// listan aparte: para ellas solo existe el mensaje.
//
// Señales (solo información disponible ANTES de mandar el mensaje):
//   M  selector real de la app sobre el mensaje (selectRelevantSkills)
//   X  skillsFromWorkContext de la app (archivos + tools del turno anterior + tipos de fuente del workspace)
//   P  evidencia generalizada del turno anterior (mismas reglas que "hizo falta", aplicadas al turno previo)
//   W  workspace: tipos de archivo + tablas/APIs que usa el código del workspace (⚠ foto de HOY)
//   Wm el campo módulo del workspace → la skill funcional de ese módulo
//   Hi lo que ABIX inyectó de verdad (histórico; mezcla versiones de la app)
//
// Uso: node evals/measure-evidence-all-skills.mjs [--ejemplos 10] [--skill sap-fi-accounting]
import fs from 'fs';
import os from 'os';
import path from 'path';
import { loadSelector, loadSkills, metaOf, SESSIONS } from './lib-selection.mjs';

const arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : undefined; };
const NEJ = Number(arg('--ejemplos') || 10);
const ONLY = arg('--skill');
const REPO = path.resolve(SESSIONS, '..', '..');
const SRC = path.join(REPO, 'src');
const TRANSCRIPTS = process.env.ABIX_TRANSCRIPTS
  || path.join(os.homedir(), '.claude', 'projects', REPO.replace(/[:\\/]/g, '-').replace(/^([A-Za-z])-/, '$1-'));

const SEL = await loadSelector();
const skills = loadSkills();
const meta = metaOf(skills);
const avail = [...skills.keys()];

// ── Tablas → módulo (tablas principales; el resto se reporta como "sin mapear") ──
const T = s => s.split(/\s+/).filter(Boolean);
const MODULE_TABLES = {
  'sap-fi-accounting': { exact: T(`BKPF BSEG ACDOCA BSID BSAD BSIK BSAK BSIS BSAS BSET BSEC BSIP SKA1 SKAT SKB1 T001 T003 T030 TBSL
      FAGLFLEXT FAGLFLEXA REGUH REGUP PAYR FEBEP FEBKO FEBRE T012 T012K LFB1 KNB1 ANLA ANLB ANLC ANEP ANEK ANLZ T093 T095
      BSID_VIEW BSAD_VIEW BSIK_VIEW BSAK_VIEW T001B T007A T007S FINSC_LEDGER FAGL_SEGM CEPC_BUKRS T042 T042Z BNKA`),
    prefix: [/^FAGL/, /^FINS/, /^T030/, /^FDM/, /^J_1/] },
  'sap-co-controlling': { exact: T(`CSKS CSKT CSKA CSKB CSKU COEP COSP COSS COBK CEPC CEPCT KEKO KEPH CKMLHD CKMLCR CKMLPP
      TKA01 TKA02 MLDOC MLDOCCCS AUFK COAS T003O TKEB TKEBL CKIS CKHS`), prefix: [/^CE[1-4]/, /^CKML/, /^COSP/, /^COSS/, /^TKE/] },
  'sap-mm-procurement': { exact: T(`EKKO EKPO EKBE EKET EKKN EBAN EBKN EINA EINE EORD MARA MARC MARD MAKT MBEW MSEG MKPF MATDOC
      RBKP RSEG LFA1 LFM1 LFM2 T156 MCHA MCH1 MCHB T001W T001L T161 T163 T024 T024E KONO MLAN MVER NSDM_V_MSEG I_MATERIALDOCUMENTITEM`),
    prefix: [/^MATDOC/, /^EK[A-Z]{2}$/] },
  'sap-sd-sales': { exact: T(`VBAK VBAP VBEP VBFA VBRK VBRP LIKP LIPS KNA1 KNVV KNVP KNVI KONV PRCD_ELEMENTS KONP KONH VBPA VBUK
      VBUP MVKE KNMT TVAK TVKO TVTW TSPA TVAP TVFK TVLK VBKD VBRL VEPO VEKP KNKK UKMBP_CMS`), prefix: [/^A\d{3}$/, /^TVA/, /^TVF/, /^PRCD_/] },
  'sap-pp-production': { exact: T(`AFKO AFPO AFRU AFVC AFVV AFFL PLKO PLPO PLAS STKO STPO STAS MAST CRHD CRCO PLAF RESB MDKP MDTB
      T024D T399X KBED MKAL S022 CAUFV`), prefix: [/^PLM?[A-Z]{2}$/] },
  'sap-qm-quality': { exact: T(`QALS QAVE QAMV QAMR QASR QASE QMEL QMFE QMUR QMSM QMMA QPMK QPAM QPCD QPAC PLMK PLMW QINF QMAT QAVE TQ30`),
    prefix: [/^QA[A-Z]{2}$/, /^QP[A-Z]{2}$/, /^TQ\d/] },
  'sap-pm-maintenance': { exact: T(`EQUI EQUZ EQKT IFLOT IFLOTX ILOA IHPA MPLA MPOS MMPT VIQMEL QMEL QMIH AFIH IMPTT IMRG T370 T370A
      T357 VIAUFKST JEST TJ02T`), prefix: [/^IMR/, /^T370/] },
  'sap-ps-projects': { exact: T(`PROJ PRPS PRTE PRHI RPSCO BPGE BPJA BPEJ PRPS_R PROJ_R TCJ1 TCJ04`), prefix: [/^TCJ/] },
  'sap-hcm-hr': { exact: T(`PCL1 PCL2 PCL4 T500P T501 T503 T512T T512W HRP1000 HRP1001 HRT1000`), prefix: [/^PA\d{4}$/, /^PB\d{4}$/, /^HRP\d{4}$/, /^T5\d\d/, /^T5[A-Z]\d/] },
  'sap-ewm-warehouse': { exact: T(`LAGP LQUA LTAK LTAP T300 T301`), prefix: [/^\/SCWM\//, /^\/SCDL\//, /^\/SAPAPO\/MAT/] },
  'sap-jva-joint-venture': { exact: [], prefix: [/^T8J/, /^JV[A-Z]{3}/] },
  'sap-re-fx-real-estate': { exact: [], prefix: [/^VI(BD|CN|CD|TM|RA|SC|OB|BE|XC|ZZ)/, /^TIV/] },
  'sap-fi-ca-contract-accounts': { exact: T(`FKKVK FKKVKP FKKVKP_ADDR EVER`), prefix: [/^DFKK/, /^FKK/, /^TFK/, /^DFMCA/] },
};
// tablas de varias áreas → cuentan para todas las que las comparten
const SHARED = { ACDOCA: ['sap-co-controlling'], QMEL: ['sap-qm-quality'], AUFK: ['sap-pp-production', 'sap-pm-maintenance'], MATDOC: [], KNA1: [], LFA1: [] };
const BAPIS = [
  [/\bBAPI_(ACC|GL|AR_|AP_|FIXACC|ASSET|ACCSTMT|BANK)/i, 'sap-fi-accounting'],
  [/\bBAPI_(COSTCENTER|PROFITCENTER|INTERNALORDER|ACC_ACTIVITY|COPA|CO_)/i, 'sap-co-controlling'],
  [/\bBAPI_(PO_|PR_|REQUISITION|GOODSMVT|MATERIAL_|INCOMINGINVOICE|INFORECORD|CONTRACT)/i, 'sap-mm-procurement'],
  [/\bBAPI_(SALESORDER|SALESDOCU|CUSTOMERQUOTATION|BILLINGDOC|OUTB_DELIVERY|DELIVERY|CUSTOMER_)|\bSD_SALESDOCUMENT_CREATE\b/i, 'sap-sd-sales'],
  [/\bBAPI_(PRODORD|PRODORDCONF|PLANNEDORDER|ROUTING|BOM|MATERIAL_BOM)/i, 'sap-pp-production'],
  [/\bBAPI_(INSPLOT|INSPOPER|QUALNOT|QPMK)/i, 'sap-qm-quality'],
  [/\bBAPI_(ALM_|EQUI|FUNCLOC|MAINTPLAN|SERVNOT)/i, 'sap-pm-maintenance'],
  [/\bBAPI_(PROJECT|BUS2001|BUS2054|NETWORK|PS_)/i, 'sap-ps-projects'],
  [/\bBAPI_(EMPLOYEE|PERSDATA|ABSENCE|PTMGR)|\bHR_READ_INFOTYPE\b|\bHR_INFOTYPE_OPERATION\b/i, 'sap-hcm-hr'],
  [/\/SCWM\/|\bBAPI_WHSE/i, 'sap-ewm-warehouse'],
  [/\bBAPI_(RE_|REBD|RECN)/i, 'sap-re-fx-real-estate'],
  [/\bFKK_|\bBAPI_CTRACDOCUMENT|\bBAPI_CTRACCONTRACTACCOUNT/i, 'sap-fi-ca-contract-accounts'],
];
function tableSkills(tab) {
  const t = tab.toUpperCase();
  const out = new Set();
  for (const [s, d] of Object.entries(MODULE_TABLES)) if (d.exact.includes(t) || d.prefix.some(r => r.test(t))) out.add(s);
  for (const s of SHARED[t] || []) out.add(s);
  return out;
}

// ── Evidencia por skill NO funcional ──
const SPEC = {
  'sap-abap': {
    file: /\.abap$/i,
    tool: /^(Read|Get|Create|Update)(Class|Program|Interface|FunctionModule|FunctionGroup|Include|LocalTypes|LocalDefinitions|LocalMacros|LocalTestClass|ObjectSource)$/,
  },
  'sap-abap-cds': {
    file: /\.(asddls|asddlxs|asbdef|srvdsrv|asdcls)$/i,
    tool: /^(Read|Get|Create|Update)(Ddl|View|MetadataExtension|BehaviorDefinition|ServiceDefinition|ServiceBinding|AccessControl)$/,
  },
  'sap-sqlscript': { file: /\.(hdbprocedure|hdbfunction|hdbtablefunction|hdbcalculationview)$/i, code: /BY\s+DATABASE\s+(PROCEDURE|FUNCTION)|IF_AMDP_MARKER_HDB/i },
  'sap-hana-cli': { file: /\.hdi(config|namespace)$|\.hdbtable$|\.hdbview$/i },
  'sap-cap-capire': { file: /(^|[\\/])(srv|db)[\\/][^\\/]+\.cds$|\.cds$/i },
  'sap-adobe-forms': {
    file: /\.sfp[fi]\./i, code: /\bFP_JOB_OPEN\b|\bFP_FUNCTION_MODULE_NAME\b|\bFP_JOB_CLOSE\b|\bSFPOUTPUTPARAMS\b|\bSFPDOCPARAMS\b/i,
    tables: /^(FPCONTEXT|FPCONTEXTT|FPINTERFACE|FPINTERFACET|FPLAYOUT|FPLAYOUTT|FPCONNECTION)$/,
  },
  'sap-brfplus': { file: /\.brf\./i, code: /\b(CL|IF)_FDT_\w+/i, tables: /^FDT_/ },
  'sap-badi-enhancement': {
    tool: /^GetEnhancement(s|Impl|Spot)$/,
    code: /\bGET\s+BADI\b|\bCALL\s+BADI\b|ENHANCEMENT-(POINT|SECTION)|\bIF_EX_\w+|\bCL_EXITHANDLER\b|\bCALL\s+CUSTOMER-FUNCTION\b/i,
    tables: /^(SXS_|SXC_|BADI_|ENHHEADER|ENHOBJ|ENHINCINX|MODSAP|MODACT|MODATTR)/,
  },
  'sap-atc-cloudification': { tables: /^(SATC_|ARS_)/ },
  'sap-clean-core': { tables: /^(ARS_|SATC_)/, file: /cloudification|objectReleaseInfo/i },
  'sap-abap-cloud': { tables: /^ARS_/ },
  sapui5: { file: /\.(view|fragment)\.xml$|\.controller\.(js|ts)$|(^|[\\/])webapp[\\/]/i },
  'sap-fiori-tools': { file: /(^|[\\/])annotations?[\\/].+\.xml$|manifest\.json$/i },
  'sapui5-cli': { file: /(^|[\\/])ui5(-[\w-]+)?\.yaml$/i },
  'sapui5-linter': { file: /\.ui5lint|ui5lint/i },
  'sap-btp-integration-suite': { file: /\.iflw$/i },
  'sap-btp-cloud-platform': { file: /(^|[\\/])(mta\.yaml|xs-security\.json)$/i },
  'sap-btp-connectivity': { file: /(^|[\\/])xs-app\.json$/i },
};

// ── Extracción de evidencia de una lista de eventos de tool ──
const SQL_TABLES = /\b(?:FROM|JOIN)\s+([\/A-Z][A-Z0-9_\/]{2,})/gi;
const toolName = n => String(n || '').replace(/^mcp__sap[-_]adt__/, '');
function tablesIn(text) { const out = new Set(); for (const m of String(text || '').matchAll(SQL_TABLES)) out.add(m[1].toUpperCase()); return out; }

/** eventos → { skills: Set (todas las skills con evidencia), tables: Set, unmappedStd: Set } */
function evidence(events) {
  const sk = new Set(); const tabs = new Set(); const unmapped = new Set();
  const addTab = t => { t = t.toUpperCase(); tabs.add(t); const s = tableSkills(t); for (const x of s) sk.add(x); let spec = false; for (const [k, v] of Object.entries(SPEC)) if (v.tables?.test(t)) { sk.add(k); spec = true; } if (!s.size && !spec && !/^[ZY]/.test(t) && !/^\//.test(t)) unmapped.add(t); };
  const codeHits = txt => {
    if (!txt) return;
    for (const [k, v] of Object.entries(SPEC)) if (v.code?.test(txt)) sk.add(k);
    for (const [r, s] of BAPIS) if (r.test(txt)) sk.add(s);
  };
  for (const e of events) {
    const n = toolName(e.name); const i = e.input || {};
    const file = i.file_path || i.path || i.notebook_path || '';
    // archivos (Read/Write/Edit/Grep/Glob)
    if (file) for (const [k, v] of Object.entries(SPEC)) if (v.file?.test(file)) sk.add(k);
    const skm = String(file).replace(/\\/g, '/').match(/\.claude\/skills\/([^/]+)\//);
    if (skm && skills.has(skm[1])) sk.add(skm[1]);
    // tools MCP
    for (const [k, v] of Object.entries(SPEC)) if (v.tool?.test(n)) sk.add(k);
    if (/^GetSqlQuery$/.test(n)) for (const t of tablesIn(i.sql_query || i.query || '')) addTab(t);
    if (/^(GetTable|GetTableContents|ReadTable|GetStructure)$/.test(n)) { const t = i.table_name || i.structure_name || i.name; if (t) addTab(t); }
    // código escrito (Write/Edit) o mandado a SAP (Create/Update*)
    const code = [i.content, i.new_string, i.source_code, i.ddl_source].filter(Boolean).join('\n');
    if (code) { codeHits(code); for (const t of tablesIn(code)) addTab(t); }
  }
  return { skills: sk, tables: tabs, unmapped };
}

// ── Workspaces: tipos de archivo + tablas/APIs que usa el código (foto de hoy) ──
const modules = {};
try { const w = JSON.parse(fs.readFileSync(path.join(SESSIONS, '..', 'workspace.json'), 'utf8')); for (const x of (w.workspaces || w)) modules[x.name.toLowerCase()] = x.module; } catch {}
const MODULE_TO_SKILL = { FI: 'sap-fi-accounting', CO: 'sap-co-controlling', MM: 'sap-mm-procurement', SD: 'sap-sd-sales', PP: 'sap-pp-production', QM: 'sap-qm-quality', PM: 'sap-pm-maintenance', PS: 'sap-ps-projects', HR: 'sap-hcm-hr', HCM: 'sap-hcm-hr', EWM: 'sap-ewm-warehouse', JVA: 'sap-jva-joint-venture', 'RE-FX': 'sap-re-fx-real-estate', 'FI-CA': 'sap-fi-ca-contract-accounts' };
const wsEv = new Map();
for (const ws of fs.existsSync(SRC) ? fs.readdirSync(SRC) : []) {
  const dir = path.join(SRC, ws);
  try { if (!fs.statSync(dir).isDirectory()) continue; } catch { continue; }
  const events = [];
  for (const f of fs.readdirSync(dir)) {
    const p = path.join(dir, f);
    let content = '';
    if (/\.(abap|asddls|asddlxs|asbdef)$/i.test(f)) { try { content = fs.readFileSync(p, 'utf8').slice(0, 200_000); } catch {} }
    events.push({ name: 'Read', input: { file_path: p, content } });
  }
  wsEv.set(ws, evidence(events).skills);
}

// ── Historial del chat (texto del usuario + workspace) para unir con los transcripts ──
const chatTurns = [];
for (const f of fs.readdirSync(SESSIONS)) {
  if (!/^\d+\.json$/.test(f)) continue;
  let msgs; try { msgs = JSON.parse(fs.readFileSync(path.join(SESSIONS, f), 'utf8')); } catch { continue; }
  if (!Array.isArray(msgs)) continue;
  for (const m of msgs) {
    if (m?.role !== 'user' || typeof m.content !== 'string') continue;
    const ts = typeof m.timestamp === 'number' ? m.timestamp : Date.parse(m.timestamp);
    if (!ts || ts < Date.parse('2026-11-01')) continue;
    chatTurns.push({ ts, text: m.content, ws: m.workspace, key: m.content.replace(/\s+/g, ' ').trim().slice(0, 50) });
  }
}

// ── Transcripts → turnos con eventos y skills inyectadas ──
const sessions = [];
let rawTurns = 0, matched = 0;
for (const f of fs.readdirSync(TRANSCRIPTS).filter(f => f.endsWith('.jsonl'))) {
  const turns = []; let cur = null;
  for (const line of fs.readFileSync(path.join(TRANSCRIPTS, f), 'utf8').split('\n')) {
    let d; try { d = JSON.parse(line); } catch { continue; }
    if (d.isSidechain) continue;
    if (d.type === 'user' && !d.isMeta) {
      const c = d.message?.content;
      const isToolResult = Array.isArray(c) && c.some(b => b.type === 'tool_result');
      if (isToolResult) continue;
      const text = typeof c === 'string' ? c : (Array.isArray(c) ? c.filter(b => b.type === 'text').map(b => b.text).join('\n') : '');
      if (!text || text.startsWith('<command-') || text.startsWith('Caveat:')) continue;
      cur = { ts: Date.parse(d.timestamp), prompt: text, events: [], injected: [...text.matchAll(/^### Skill: ([\w-]+)/gm)].map(m => m[1]) };
      turns.push(cur); rawTurns++;
    } else if (d.type === 'assistant' && cur) {
      for (const b of d.message?.content || []) if (b.type === 'tool_use') cur.events.push({ name: b.name, input: b.input });
    }
  }
  // unir con el chat (mismo texto, ±15 min) para tener el mensaje del usuario y el workspace
  const out = [];
  for (const t of turns) {
    const norm = t.prompt.replace(/\s+/g, ' ');
    const c = chatTurns.find(x => Math.abs(x.ts - t.ts) < 15 * 60_000 && x.key.length >= 8 && norm.includes(x.key));
    if (!c) continue;
    matched++;
    out.push({ ...t, text: c.text, ws: String(c.ws || '').toLowerCase(), ev: evidence(t.events) });
  }
  if (out.length) sessions.push(out);
}

// ── Señales y variantes ──
const S = {
  M: t => SEL.selectRelevantSkills(t.text, modules[t.ws], avail, meta),
  X: (t, prev) => SEL.skillsFromWorkContext({
    touchedFiles: (prev?.events || []).map(e => e.input?.file_path).filter(Boolean),
    mcpTools: (prev?.events || []).map(e => e.name).filter(n => /^mcp__/.test(n)),
    workspaceFiles: fs.existsSync(path.join(SRC, t.ws || '_')) ? fs.readdirSync(path.join(SRC, t.ws)) : [],
  }, avail),
  P: (t, prev) => [...(prev?.ev.skills || [])],
  W: t => [...(wsEv.get(t.ws) || [])],
  Wm: t => (MODULE_TO_SKILL[modules[t.ws]] ? [MODULE_TO_SKILL[modules[t.ws]]] : []),
  Hi: t => t.injected,
  // Mt: tablas nombradas en el mensaje. Solo nombres exactos del diccionario o prefijos alfabéticos (DFKK*, VIBD*…):
  // los patrones con dígitos (A001, PA0001) tienen forma de dato y un dato nunca activa una skill.
  Mt: t => { const out = new Set(); for (const m of t.text.matchAll(/[A-Za-z][A-Za-z0-9_]{2,}/g)) { const tok = m[0].toUpperCase(); for (const [sk, d] of Object.entries(MODULE_TABLES)) if (d.exact.includes(tok) || d.prefix.some(r => !/\d/.test(r.source) && r.test(tok))) out.add(sk); for (const [sk, v] of Object.entries(SPEC)) if (v.tables?.test(tok) && tok.length > 4) out.add(sk); } return [...out]; },
};
const VARIANTS = {
  'histórico (lo que ABIX inyectó)': 'Hi',
  'mensaje (M)': 'M',
  'app actual (M+X)': 'M X',
  'M+X+P (turno anterior)': 'M X P',
  'M+X+P+Mt (tablas en msj)': 'M X P Mt',
  'M+X+P+W (workspace)': 'M X P W',
  'M+X+P+Wm (módulo ws)': 'M X P Wm',
  'M+X+P+Mt+W': 'M X P Mt W',
  'todo (M+X+P+Mt+W+Wm)': 'M X P Mt W Wm',
};
const pick = (t, prev, sig) => new Set(sig.split(' ').flatMap(k => S[k](t, prev)).filter(s => skills.has(s)));

const size = s => Math.min(skills.get(s)?.raw.length || 0, 20_000);
const st = {}; const cost = {};
for (const v of Object.keys(VARIANTS)) { st[v] = {}; cost[v] = 0; for (const s of avail) st[v][s] = { need: 0, hit: 0, inject: 0, noise: 0 }; }
const unmappedCount = new Map();
const tabKinds = { modulo: 0, z: 0, ddic: 0, otra: 0 };
const missEx = {};
let nTurns = 0;
for (const turns of sessions) {
  nTurns += turns.length;
  const sessNeed = new Set(turns.flatMap(t => [...t.ev.skills]));
  for (const t of turns) for (const u of t.ev.unmapped) unmappedCount.set(u, (unmappedCount.get(u) || 0) + 1);
  for (const t of turns) for (const tb of t.ev.tables) tabKinds[tableSkills(tb).size ? 'modulo' : /^[ZY]/.test(tb) ? 'z' : /^(DD|TADIR|E07|TRDIR|REPOSRC|TFDIR|TSTC|SEO|T100|DWINACTIV|TDEVC|TVDIR|CFD_|ARS_|SATC_)/.test(tb) ? 'ddic' : 'otra']++;
  for (const [v, sig] of Object.entries(VARIANTS)) {
    const loaded = new Set();
    turns.forEach((t, i) => {
      const now = pick(t, turns[i - 1], sig);
      const have = new Set([...loaded, ...now]);
      for (const s of now) if (!loaded.has(s)) { st[v][s].inject++; cost[v] += size(s); if (!sessNeed.has(s)) st[v][s].noise++; }
      for (const s of t.ev.skills) {
        if (!st[v][s]) continue;
        st[v][s].need++;
        if (have.has(s)) st[v][s].hit++;
        else if (v === 'app actual (M+X)') (missEx[s] ||= []).push(`[${t.ws || 'general'}] "${t.text.slice(0, 80).replace(/\s+/g, ' ')}"`);
      }
      for (const s of now) loaded.add(s);
    });
  }
}

// ── Informe ──
const pct = (a, b) => b ? `${Math.round(100 * a / b)}%`.padStart(4) : '   —';
console.log(`Transcripts: ${TRANSCRIPTS}`);
console.log(`Turnos en transcripts ${rawTurns}, unidos con el chat ${matched} (${sessions.length} sesiones, ${nTurns} turnos medidos).\n`);
const vnames = Object.keys(VARIANTS);
const short = ['hist', 'M', 'M+X', '+P', '+P+Mt', '+P+W', '+P+Wm', '+P+Mt+W', 'todo'];
const byCat = {};
for (const s of avail) (byCat[skills.get(s).cat] ||= []).push(s);
console.log('Cobertura = turnos en que la skill hizo falta y el modelo la tenía · iny = inyecciones nuevas · sin uso = de esas, en sesiones donde nunca hizo falta\n');
for (const [cat, list] of Object.entries(byCat)) {
  console.log(`══ ${cat} ══`);
  console.log(`  ${'skill'.padEnd(30)} ${'falta'.padStart(5)}  ${short.map(x => x.padStart(13)).join('')}`);
  for (const s of list.sort()) {
    if (ONLY && s !== ONLY) continue;
    const need = st[vnames[0]][s].need;
    const cells = vnames.map(v => { const x = st[v][s]; return `${pct(x.hit, x.need)} ${String(x.inject).padStart(3)}/${String(x.noise).padEnd(3)}`.padStart(13); });
    console.log(`  ${s.padEnd(30)} ${String(need).padStart(5)}  ${cells.join('')}`);
  }
  console.log('');
}
console.log('Celdas: cobertura  inyecciones/sin uso.  "falta" = turnos en que hizo falta (0 = sin evidencia observable).\n');
console.log('Costo: caracteres de skills inyectadas (tope 20K por skill), total y por turno:');
for (const v of vnames) console.log(`  ${v.padEnd(34)} ${String(Math.round(cost[v] / 1000)).padStart(6)}K   ${String(Math.round(cost[v] / nTurns / 4)).padStart(5)} tokens/turno`);
console.log(`\nTablas por turno (turno×tabla): de un módulo mapeado ${tabKinds.modulo}, Z/Y ${tabKinds.z}, diccionario/repositorio ${tabKinds.ddic}, otras estándar ${tabKinds.otra}`);
console.log('\nTablas estándar consultadas que el diccionario no asigna a un módulo (top 30):');
console.log('  ' + [...unmappedCount].sort((a, b) => b[1] - a[1]).slice(0, 30).map(([t, n]) => `${t}(${n})`).join(' '));
for (const [s, ex] of Object.entries(missEx)) {
  if (ONLY && s !== ONLY) continue;
  if (!ex.length) continue;
  console.log(`\nNo cubiertos por la app actual — ${s} (${ex.length}), últimos ${Math.min(NEJ, ex.length)}:`);
  for (const x of ex.slice(-NEJ)) console.log('  ' + x);
}
