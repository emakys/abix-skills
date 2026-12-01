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

let bad = 0;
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
  // Fin de la sección "When to Use This Skill": el siguiente `## ` fuera de bloques de código.
  let i = lines.findIndex(l => /^## When to Use This Skill/.test(l));
  if (i < 0) throw new Error(`${rel}: sin "## When to Use This Skill"`);
  let fence = false, at = lines.length;
  for (let j = i + 1; j < lines.length; j++) {
    if (/^\s*(```|~~~)/.test(lines[j])) { fence = !fence; continue; }
    if (!fence && /^## /.test(lines[j])) { at = j; break; }
  }
  const out = [...lines.slice(0, at), ...wanted.split(/\r?\n/), '', ...lines.slice(at)].join(eol);
  if (out !== text) {
    bad++;
    if (!check) fs.writeFileSync(f, out);
  }
  console.log(`${rel}: ${out === text ? 'al día' : check ? 'FALTA o difiere' : 'aplicado'}`);
}
if (check && bad) process.exit(1);
