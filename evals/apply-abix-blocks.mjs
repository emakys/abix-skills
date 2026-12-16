#!/usr/bin/env node
// Bloques ABIX ("pasos" con checklist) en skills que se siguen sincronizando con secondsky: el sync
// reemplaza SKILL.md, así que el bloque vive acá y se re-aplica. Va después de la sección
// "## When to Use This Skill", entre `<!-- ABIX:pasos -->` y `<!-- /ABIX:pasos -->`; re-ejecutar
// lo regenera sin duplicarlo.
//
// Uso: node evals/apply-abix-blocks.mjs           (aplica)
//      node evals/apply-abix-blocks.mjs --check   (sale con 1 si algún bloque falta o difiere)
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const check = process.argv.includes('--check');
const START = '<!-- ABIX:pasos — lo escribe evals/apply-abix-blocks.mjs; re-aplicar tras cada sync con secondsky -->';
const END = '<!-- /ABIX:pasos -->';
const FENCE = '```';

const BLOCKS = {
  'core/sap-cap-capire': `## ABIX — Pasos para trabajar en un proyecto CAP

${FENCE}
Antes de crear o cambiar código CAP:
- [ ] 0. Proyecto: package.json (versión de @sap/cds, Node.js) o pom.xml (Java); \`cds version\` si hay CLI
- [ ] 1. Modelo y servicios: leer db/ y srv/ del repo antes de proponer entidades o servicios
- [ ] 2. Persistencia: \`cds.requires.db\` (SQLite en desarrollo, HANA/HDI en producción)
- [ ] 3. Validar en local: \`cds compile\` o \`cds watch\`
- [ ] 4. Autorización: @requires / @restrict y los roles que los usan
${FENCE}

- **Despliegue:** no ejecutes \`cds deploy\`, \`cf deploy\` ni \`mbt build\` por tu cuenta: propón el
  comando y lo corre el usuario.
- **Credenciales:** nunca en archivos versionados (\`default-env.json\`, \`.cdsrc-private.json\` y
  \`.env\` van fuera de git).
- **Versiones:** las de "Version Information" son de cuando se escribió la skill; manda el
  \`package.json\` del proyecto.`,

  'core/sap-ai-core': `## ABIX — Pasos para trabajar con SAP AI Core

${FENCE}
Antes de configurar o llamar a SAP AI Core:
- [ ] 0. Desde dónde se llama: ABAP (skill sap-abap, references/generative-ai.md), CAP/Node.js o Java (skill sap-cloud-sdk-ai) o la API REST directa
- [ ] 1. Plan del servicio: Generative AI Hub solo con el plan Extended
- [ ] 2. Resource group y deployment de orchestration existentes (GET /v2/lm/deployments) antes de crear otro
- [ ] 3. Modelos disponibles en el tenant (GET /v2/lm/scenarios/foundation-models/models): los nombres de esta skill son ejemplos
${FENCE}

- **Sin acceso al tenant:** ABIX se conecta a SAP por ADT (ABAP); no ve AI Core. Lo que depende del
  tenant (plan, modelos, deployments) se le presenta al usuario como "a verificar", con el comando
  para hacerlo.
- **Credenciales del service key** (\`clientid\`, \`clientsecret\`): solo en variables de entorno o en
  un \`.env\` fuera de git; nunca en el repo ni en el chat.`,

  'core/sap-cloud-sdk-ai': `## ABIX — Pasos para trabajar con el SAP Cloud SDK for AI

${FENCE}
Antes de escribir código con el SDK:
- [ ] 0. Lenguaje y versión: package.json (@sap-ai-sdk/*) o pom.xml (com.sap.ai.sdk); Node.js 20+ o Java 17+
- [ ] 1. v1 o v2: si el proyecto usa v1, leer references/v1-to-v2-migration.md antes de mezclar APIs
- [ ] 2. Conexión: binding de AI Core en BTP; en local, AICORE_SERVICE_KEY o \`cds bind\`
- [ ] 3. Deployment de orchestration en el resource group y modelos del tenant (los de esta skill son ejemplos)
${FENCE}

- **Desde ABAP no se usa este SDK** (es para Node.js y Java): ver la skill sap-abap,
  references/generative-ai.md (ABAP AI SDK, solo ABAP Cloud).
- **Sin acceso al tenant:** ABIX se conecta a SAP por ADT (ABAP); no ve AI Core. Lo que depende del
  tenant (deployments, modelos) se le presenta al usuario como "a verificar".
- **Credenciales:** \`AICORE_SERVICE_KEY\` solo en una variable de entorno o en un \`.env\` fuera de git;
  nunca en el repo ni en el chat.`,

  'tooling/sap-abap-cloud': `## ABIX — Pasos antes de clasificar o escribir código ABAP Cloud

${FENCE}
Antes de clasificar una extensión o escribir ABAP Cloud:
- [ ] 0. Sistema: S/4HANA 2022+ (SAP_BASIS 7.57+) o BTP ABAP Environment admiten ABAP Cloud; S/4HANA anterior o ECC, no
- [ ] 1. Versión de lenguaje del objeto Z: PROGDIR-UCCHECK / DDDDLSRC-ABAP_LANGUAGE_VERSION ('5' = ABAP Cloud)
- [ ] 2. Cada objeto SAP que use: ¿liberado (C1)? → ARS_W_API_STATE (skill sap-clean-core, sección 0)
- [ ] 3. Nivel A-D de la extensión = el más bajo de lo que usa
${FENCE}

- **ECC:** no existe ABAP for Cloud Development. El modelo A-D sirve solo para evaluar el código Z de
  cara a una migración a S/4HANA (skill sap-abap-cloud-migration).
- **Consultas** con la tool \`GetSqlQuery\` (Claude Code \`mcp__sap-adt__GetSqlQuery\`, Codex
  \`mcp__sap_adt__GetSqlQuery\`): una línea de 200 caracteres como máximo, alias \`A~CAMPO\`.`,

  'tooling/sap-abap-cloud-migration': `## ABIX — Pasos antes de evaluar o remediar código Z

${FENCE}
Antes de evaluar o remediar código Z:
- [ ] 0. Origen y destino: ECC → S/4HANA (conversión) o S/4HANA clásico → ABAP Cloud (clean core)
- [ ] 1. Release: SAP_BASIS del bloque <sistema_sap> o de CVERS
- [ ] 2. Hallazgos: en ABIX, comando /atc [VARIANTE] (niveles A-D con el repositorio de cloudificación de sap-clean-core)
- [ ] 3. Por objeto: reemplazo liberado, wrapper o queda en nivel B/C; la corrección es una propuesta que aprueba el usuario
${FENCE}

- **ECC:** los objetos SAP que usa el código Z se comparan con el repositorio de cloudificación que
  trae la skill sap-clean-core (sin SAP S/4HANA conectado no hay estado de liberación que consultar).
- **Nada se escribe en SAP desde el modelo:** el código corregido va al repo y lo despliega ABIX.`,

  'tooling/sap-atc-cloudification': `## ABIX — Pasos con el ATC de cloudificación

${FENCE}
Antes de configurar o leer el ATC de cloudificación:
- [ ] 0. Dónde corre: el ATC de cloudificación corre en S/4HANA 2022+ o BTP; un ECC se revisa en remoto desde ese sistema central
- [ ] 1. En ABIX: comando /atc [VARIANTE] (sin variante usa la del sistema; corre en segundo plano)
- [ ] 2. Prioridades 1-3 → niveles A-D con el repositorio de cloudificación de sap-clean-core
- [ ] 3. Corrección: propuesta que aprueba el usuario; el código va al repo
${FENCE}`,

  'tooling/sap-api-style': `## ABIX — Cuándo aplica esta skill

Esta skill es para **documentar** APIs (nombres, plantillas de documentación, deprecación). Para
**construir** un servicio OData en ABAP (RAP, CDS, service definition y binding) aplican las skills
sap-abap y sap-abap-cds.`,

  'tooling/sap-hana-cli': `## ABIX — Antes de usar hana-cli

${FENCE}
Antes de proponer comandos de hana-cli:
- [ ] 0. ¿Hay hana-cli instalada y una conexión directa a HANA (usuario de base de datos)? ABIX no la tiene: se conecta a SAP por ADT
- [ ] 1. Proponer el comando; lo ejecuta el usuario
- [ ] 2. Credenciales en el almacén de hana-cli o variables de entorno; nunca en el repo ni en el chat
${FENCE}`,

  'ui/sap-fiori-tools': `## ABIX — Pasos antes de generar o cambiar una app Fiori

${FENCE}
Antes de generar o cambiar una app Fiori:
- [ ] 0. ¿App estándar de SAP o desarrollo propio? Una app estándar (F1234…) es consulta funcional o de extensibilidad, no generación
- [ ] 1. Backend: OData V4 de RAP (service binding) o V2; en ECC no hay RAP: OData V2 de SEGW o CDS con @OData.publish
- [ ] 2. Fiori Elements: anotaciones UI en la CDS (metadata extension) antes que tocar el frontend
- [ ] 3. Generar o editar con Fiori tools (VS Code o BAS): lo hace el usuario; ABIX no las ejecuta
${FENCE}

- **MCP de Fiori tools:** ABIX no lo incluye (ver la sección "MCP Tools" más abajo).
- **Despliegue** (\`npm run deploy\`, \`fiori deploy\`): propón el comando; lo corre el usuario, con las
  credenciales fuera del repo.`,

  'ui/sapui5': `## ABIX — Pasos antes de escribir código UI5

${FENCE}
Antes de escribir código UI5:
- [ ] 0. Versión de UI5: "minUI5Version" del manifest.json o ui5.yaml; en un servidor ABAP, componente SAP_UI en CVERS
- [ ] 1. Modelo OData V2 o V4 (APIs distintas)
- [ ] 2. ¿Freestyle o Fiori Elements? Si es Elements, primero anotaciones (skill sap-fiori-tools)
- [ ] 3. Solo APIs y controles de esa versión; nada obsoleto (skill sapui5-linter)
${FENCE}

En un ECC la UI5 del servidor suele ser antigua: verifica la versión antes de usar controles o APIs
nuevas (\`SELECT COMPONENT, RELEASE, EXTRELEASE FROM CVERS WHERE COMPONENT = 'SAP_UI'\`).`,

  'ui/sapui5-cli': `## ABIX — Pasos antes de usar UI5 Tooling

${FENCE}
Antes de proponer comandos de UI5 Tooling:
- [ ] 0. Versión: @ui5/cli del package.json y specVersion del ui5.yaml
- [ ] 1. Proponer el comando (ui5 serve, ui5 build…); lo ejecuta el usuario
- [ ] 2. Despliegue a un sistema ABAP: credenciales en variables de entorno o .env fuera de git, nunca en ui5.yaml versionado
${FENCE}`,

  'ui/sapui5-linter': `## ABIX — Pasos antes de correr el linter

${FENCE}
Antes de proponer el linter de UI5:
- [ ] 0. Versión de @ui5/linter y versión de UI5 objetivo (la migración a 2.x cambia las reglas)
- [ ] 1. Proponer el comando (ui5lint); lo ejecuta el usuario
- [ ] 2. Autocorrección: revisar el diff en el repo antes de aceptarla
${FENCE}`,

  'core/sap-hana-ml': `## ABIX — Pasos para trabajar con hana-ml

${FENCE}
Antes de escribir código hana-ml:
- [ ] 0. Base de datos: SAP HANA 2.0 SPS03+ o HANA Cloud, con PAL/APL instaladas y licenciadas
- [ ] 1. Conexión: host, puerto SQL, TLS y un usuario de base de datos con permisos (para PAL, el rol AFL__SYS_AFL_AFLPAL_EXECUTE)
- [ ] 2. Datos: filtrar y proyectar en HANA (el DataFrame es perezoso); \`collect()\` solo de resultados chicos
- [ ] 3. Versión instalada: \`pip show hana-ml\` (la de esta skill es de cuando se escribió)
${FENCE}

- **Sin acceso directo a HANA:** ABIX se conecta a SAP por ADT y \`GetSqlQuery\` corre ABAP SQL, no SQL
  nativo de HANA: no puede comprobar si PAL/APL están instaladas. Pídele al usuario que lo confirme.
- **Credenciales:** con \`ConnectionContext(userkey=...)\` (hdbuserstore) o variables de entorno; nunca
  la contraseña en el código ni en el repo.`,
};

// Dónde va el bloque cuando no se usa la sección "When to Use This Skill".
const ANCHORS = {
  'tooling/sap-abap-cloud': '## Workflow',
  'tooling/sap-abap-cloud-migration': '## Workflow',
  'tooling/sap-atc-cloudification': '## Overview',
  'tooling/sap-hana-cli': '## Quick Start',
};

// Secciones del original que en ABIX describen algo que no existe: se reemplaza el cuerpo entero.
const SECTIONS = {
  'core/sap-cap-capire': {
    '## MCP Integration': `<!-- ABIX: sección reemplazada por evals/apply-abix-blocks.mjs (ABIX no incluye el MCP de CAP) -->
ABIX no incluye el MCP de CAP (\`search_model\`, \`search_docs\`), ni los agentes ni el lanzador de LSP que
menciona el original: busca entidades, servicios, aspectos y handlers en los archivos \`.cds\` y en
\`db/\`, \`srv/\` y \`app/\` del repo. Si el usuario configura el MCP de CAP por su cuenta, la guía está en
\`references/mcp-integration.md\` y los casos de uso en \`references/mcp-use-cases.md\`.`,
  },
  'ui/sapui5': {
    '## Using MCP Tools (New in v2.0.0)': `<!-- ABIX: sección reemplazada por evals/apply-abix-blocks.mjs (ABIX no incluye el MCP de UI5) -->
ABIX no incluye el MCP de UI5 (\`@ui5/mcp-server\`) ni los agentes y comandos (\`/ui5-scaffold\`, \`/ui5-api\`…)
que menciona el original: usa las references y las plantillas de esta skill. Si el usuario configura el
MCP por su cuenta, la guía está en \`references/mcp-integration.md\`.`,
    '## Bundled Reference Files': `<!-- ABIX: lista repetida con "Bundled Resources" (abajo); reemplazada por evals/apply-abix-blocks.mjs -->
La lista de references está en "Bundled Resources", al final, y en el índice de references que arma ABIX.`,
    '## Instructions for Claude': `<!-- ABIX: compactada por evals/apply-abix-blocks.mjs (límite de 500 líneas) -->
Patrones asíncronos (\`sap.ui.define\`, \`async: true\`), vistas XML, data binding (protege contra XSS),
plantillas de \`templates/\`, references para el detalle y ejemplos probados; seguridad, rendimiento y accesibilidad.`,
  },
  'ui/sap-fiori-tools': {
    '## MCP Tools (AI-Assisted Development)': `<!-- ABIX: sección reemplazada por evals/apply-abix-blocks.mjs (ABIX no incluye el MCP de Fiori tools) -->
ABIX no incluye el MCP de Fiori tools (\`@sap-ux/fiori-mcp-server\`: \`search_docs\`, \`list_fiori_apps\`,
\`execute_functionality\`…): usa las references de esta skill y deja la generación al usuario en VS Code o BAS.`,
  },
};

// Secciones que se mueven a una reference (para bajar de 500 líneas sin perder contenido). Se toman
// del SKILL.md recién sincronizado, así que la reference se actualiza con el original.
const MOVES = {
  'ui/sapui5-cli': [
    ['## Decision Trees', 'decision-trees.md', 'UI5 CLI — Decision Trees'],
    ['## Known Issues & Limitations', 'known-issues.md', 'UI5 CLI — Known Issues & Limitations'],
  ],
};

/** Mueve el cuerpo de una sección `## ` a references/<file> y deja un puntero con sus subtítulos. */
function moveSection(lines, rel, heading, file, title) {
  const i = lines.findIndex(l => l.trim() === heading);
  if (i < 0) throw new Error(`${rel}: sin "${heading}"`);
  let fence = false, end = lines.length;
  for (let j = i + 1; j < lines.length; j++) {
    if (/^\s*(```|~~~)/.test(lines[j])) { fence = !fence; continue; }
    if (!fence && /^## /.test(lines[j])) { end = j; break; }
  }
  const body = lines.slice(i + 1, end);
  if (body.some(l => l.includes(`references/${file}`))) return lines; // ya movida
  while (body.length && /^\s*(---)?\s*$/.test(body[body.length - 1])) body.pop();
  while (body.length && !body[0].trim()) body.shift();
  const subs = [];
  fence = false;
  for (const l of body) {
    if (/^\s*(```|~~~)/.test(l)) { fence = !fence; continue; }
    if (!fence && /^### /.test(l)) subs.push(l.replace(/^###\s+/, '').replace(/[`*]/g, '').trim());
  }
  const ref = [`# ${title}`, '', `<!-- ABIX: sección movida desde SKILL.md por evals/apply-abix-blocks.mjs (límite de 500 líneas). Contenido de secondsky/sap-skills, GPL-3.0. -->`, '',
    ...body.map(l => l.replace(/^### /, '## ').replace(/^#### /, '### ')), ''].join('\n');
  if (!check) fs.writeFileSync(path.join(ROOT, rel, 'references', file), ref);
  return [...lines.slice(0, i + 1), '', `Detalle en \`references/${file}\`${subs.length ? `: ${subs.join(' · ')}` : ''}.`, '', ...lines.slice(end)];
}

/** Reemplaza el cuerpo de una sección `## ` (hasta el siguiente `## ` fuera de código). */
function replaceSection(lines, heading, body) {
  const i = lines.findIndex(l => l.trim() === heading);
  if (i < 0) return lines;
  let fence = false, end = lines.length;
  for (let j = i + 1; j < lines.length; j++) {
    if (/^\s*(```|~~~)/.test(lines[j])) { fence = !fence; continue; }
    if (!fence && /^## /.test(lines[j])) { end = j; break; }
  }
  return [...lines.slice(0, i + 1), '', ...body.split('\n'), '', ...lines.slice(end)];
}

// Palabras clave de plugin.json (las de secondsky se pisan en cada sync). Las originales
// disparaban la skill con palabras de todos los días en ABIX ("xml" por abapGit, "rest", "sqlscript").
const KEYWORDS = {
  'tooling/sap-api-style': ['sap-api-style', 'api style', 'openapi', 'swagger', 'api documentation',
    'documentar api', 'documentación de la api', 'api deprecation', 'deprecar api', 'naming conventions api'],
  'tooling/sap-hana-cli': ['sap-hana-cli', 'hana-cli', 'hana cli', 'hdi container', 'contenedor hdi',
    'hana cloud cli'],
  // ui: entraban por "http", "json", "fiori" a secas (consultas funcionales sobre apps estándar).
  'ui/sap-fiori-tools': ['sap-fiori-tools', 'fiori tools', 'fiori elements', 'list report', 'object page',
    'page editor', 'guided development', 'generador fiori', 'fiori generator', 'adaptation project'],
  'ui/sapui5': ['sapui5', 'openui5', 'ui5', 'xml view', 'vista xml', 'sap.m', 'sap.ui', 'custom control',
    'control ui5', 'controlador ui5', 'manifest.json', 'freestyle'],
  'ui/sapui5-cli': ['sapui5-cli', 'ui5 cli', '@ui5/cli', 'ui5.yaml', 'ui5 build', 'ui5 serve', 'ui5 tooling'],
  'ui/sapui5-linter': ['sapui5-linter', 'ui5 linter', '@ui5/linter', 'ui5lint', 'ui5 2.0', 'ui5 2.x'],
  // btp / data / hana-ml (dic-2026, evals/measure-evidence-all-skills.mjs sobre 2566 mensajes): entraban por
  // palabras sueltas de todos los días — "job" (31), "http" (21), "application" (19), "custom" (18),
  // "service", "work", "build", "suite", "json", "logging", "sqlscript" — sin ningún trabajo de BTP/SAC.
  'btp/sap-btp-best-practices': ['sap-btp-best-practices', 'btp best practices', 'buenas prácticas btp', 'cloud foundry',
    'kyma', 'subaccount', 'subcuenta', 'global account', 'btp account model'],
  'btp/sap-btp-build-work-zone-advanced': ['sap-btp-build-work-zone-advanced', 'work zone', 'build work zone', 'sap build work zone'],
  'btp/sap-btp-business-application-studio': ['sap-btp-business-application-studio', 'business application studio', 'sap bas', 'dev space'],
  'btp/sap-btp-cias': ['sap-btp-cias', 'cias', 'cloud integration automation'],
  'btp/sap-btp-cloud-logging': ['sap-btp-cloud-logging', 'cloud logging', 'sap cloud logging'],
  'btp/sap-btp-cloud-platform': ['sap-btp-cloud-platform', 'btp cloud platform', 'sap btp platform', 'serverless'],
  'btp/sap-btp-cloud-transport-management': ['sap-btp-cloud-transport-management', 'cloud transport management', 'ctms',
    'transport management service'],
  'btp/sap-btp-connectivity': ['sap-btp-connectivity', 'cloud connector', 'connectivity service', 'destination service',
    'btp destination', 'principal propagation'],
  'btp/sap-btp-developer-guide': ['sap-btp-developer-guide', 'btp developer guide'],
  'btp/sap-btp-integration-suite': ['sap-btp-integration-suite', 'integration suite', 'cloud integration', 'iflow', 'i-flow',
    'cpi', 'api management'],
  'btp/sap-btp-intelligent-situation-automation': ['sap-btp-intelligent-situation-automation', 'intelligent situation automation',
    'situation handling'],
  'btp/sap-btp-job-scheduling': ['sap-btp-job-scheduling', 'job scheduling service', 'job scheduler service', 'btp job scheduling',
    'jobscheduler'],
  'btp/sap-btp-master-data-integration': ['sap-btp-master-data-integration', 'master data integration', 'mdi'],
  'btp/sap-btp-service-manager': ['sap-btp-service-manager', 'btp service manager', 'service manager', 'smctl', 'service broker'],
  'data/sap-datasphere': ['sap-datasphere', 'datasphere', 'data warehouse cloud', 'dwc'],
  'data/sap-hana-cloud-data-intelligence': ['sap-hana-cloud-data-intelligence', 'data intelligence', 'sap data intelligence'],
  'data/sap-sac-custom-widget': ['sap-sac-custom-widget', 'custom widget', 'sac widget', 'widget sac'],
  'data/sap-sac-planning': ['sap-sac-planning', 'sac', 'sac planning', 'analytics cloud planning', 'planificación sac'],
  'data/sap-sac-scripting': ['sap-sac-scripting', 'sac scripting', 'analytics designer', 'optimized story'],
  'core/sap-hana-ml': ['sap-hana-ml', 'hana-ml', 'hana ml', 'predictive analysis library', 'automated predictive library'],
};

// Marca de fin del núcleo (skillSelection.skillBody inyecta hasta ahí, sin el tope de 20.000):
// estas dos pasaban el tope y perdían el final de "Output Format", la plantilla de salida.
// Lo que sigue (References, Related Skills) son punteros que el índice de ABIX ya muestra.
const CORE_END = '<!-- abix:fin-nucleo -->';
const MARKERS = {
  'tooling/sap-abap-cloud-migration': '## References',
  'tooling/sap-abap-cloud': '## References',
};

let bad = 0;
for (const [rel, heading] of Object.entries(MARKERS)) {
  const f = path.join(ROOT, rel, 'SKILL.md');
  const text = fs.readFileSync(f, 'utf8');
  const eol = text.includes('\r\n') ? '\r\n' : '\n';
  const lines = text.split(/\r?\n/).filter(l => l.trim() !== CORE_END);
  const i = lines.findIndex(l => l.trim() === heading);
  if (i < 0) throw new Error(`${rel}: sin "${heading}"`);
  const out = [...lines.slice(0, i), CORE_END, ...lines.slice(i)].join(eol);
  if (out !== text) { bad++; if (!check) fs.writeFileSync(f, out); }
  console.log(`${rel}: marca de núcleo ${out === text ? 'al día' : check ? 'FALTA' : 'aplicada'}`);
}
for (const [rel, kws] of Object.entries(KEYWORDS)) {
  const pj = path.join(ROOT, rel, 'plugin.json');
  const plugin = JSON.parse(fs.readFileSync(pj, 'utf8'));
  const same = JSON.stringify(plugin.keywords) === JSON.stringify(kws);
  if (!same) {
    bad++;
    if (!check) { plugin.keywords = kws; fs.writeFileSync(pj, JSON.stringify(plugin, null, 2) + '\n'); }
  }
  console.log(`${rel}/plugin.json: ${same ? 'al día' : check ? 'FALTA o difiere' : 'keywords aplicadas'}`);
}
for (const [rel, block] of Object.entries(BLOCKS)) {
  const f = path.join(ROOT, rel, 'SKILL.md');
  const text = fs.readFileSync(f, 'utf8');
  const eol = text.includes('\r\n') ? '\r\n' : '\n';
  const wanted = [START, block, END].join('\n').replace(/\n/g, eol);
  // Quitar un bloque previo.
  const re = new RegExp(`${START.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[\\s\\S]*?${END}(\\r?\\n)*`);
  const base = text.replace(re, '');
  let lines = base.split(/\r?\n/);
  for (const [heading, body] of Object.entries(SECTIONS[rel] || {})) lines = replaceSection(lines, heading, body);
  for (const [heading, file, title] of MOVES[rel] || []) lines = moveSection(lines, rel, heading, file, title);
  // Por defecto, al final de la sección "When to Use This Skill" (el siguiente `## ` fuera de código);
  // si la skill no la tiene, antes del primer `## ` (o del título de ANCHORS).
  let at = lines.length;
  const anchor = ANCHORS[rel];
  const i = anchor ? -1 : lines.findIndex(l => /^## When to Use This Skill/.test(l));
  if (i >= 0) {
    let fence = false;
    for (let j = i + 1; j < lines.length; j++) {
      if (/^\s*(```|~~~)/.test(lines[j])) { fence = !fence; continue; }
      if (!fence && /^## /.test(lines[j])) { at = j; break; }
    }
  } else {
    let fence = false, found = -1;
    for (let j = 0; j < lines.length; j++) {
      if (/^\s*(```|~~~)/.test(lines[j])) { fence = !fence; continue; }
      if (!fence && (anchor ? lines[j].trim() === anchor : /^## /.test(lines[j]))) { found = j; break; }
    }
    if (found < 0) throw new Error(`${rel}: sin ${anchor ? `"${anchor}"` : 'títulos ##'}`);
    at = found;
  }
  const out = [...lines.slice(0, at), ...wanted.split(/\r?\n/), '', ...lines.slice(at)].join(eol);
  if (out !== text) {
    bad++;
    if (!check) fs.writeFileSync(f, out);
  }
  console.log(`${rel}: ${out === text ? 'al día' : check ? 'FALTA o difiere' : 'aplicado'}`);
}
if (check && bad) process.exit(1);
