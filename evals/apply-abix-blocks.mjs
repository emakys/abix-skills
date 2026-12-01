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
};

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
