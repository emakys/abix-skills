# Banco de pruebas de las skills SAP de ABIX

Mide si las skills realmente mejoran las respuestas del modelo, con casos sacados de chats reales y
respuestas verificadas contra un sistema SAP. Se corre **antes de publicar** skills o una versión de
ABIX que toque la selección o inyección de skills (`src/services/skillSelection.ts`).

## Requisitos

- ABIX conectado a un sistema SAP (los scripts usan la conexión activa: `~/.codex/sap-adt.env`, solo lectura).
- App en `C:\sap-cockpit` (o `ABIX_APP`) y repo de trabajo con las skills instaladas en
  `C:\dev\sap-cockpit\.claude\skills` (o `ABIX_WORK_REPO`).
- CLI de Claude (`claude.cmd` de npm). Cada corrida completa cuesta unos US$4-5 con Sonnet.

## Scripts

| Script | Qué hace |
|---|---|
| `run-evals.mjs` | Corre los casos de `cases.json` con el CLI de Claude y el MCP de SAP en `readonly`, inyectando las skills igual que ABIX, y califica cada respuesta. Resultado en `results/<fecha>/` (`summary.md` + `results.json`). |
| `audit-mcp-tool-names.mjs` | Revisa que toda tool MCP que nombran las skills exista en el `tools/list` real. Sale con código 1 si encuentra nombres inexistentes (revisar a mano: algunos son ejemplos legítimos, p. ej. en `sap-api-style`). |
| `apply-descriptions.mjs` | Fuente de las descripciones en español de las 53 skills (marca `# ABIX:`). Re-aplicarlo después de sincronizar con secondsky. |
| `apply-licenses.mjs` | `LICENSE` de las 36 skills de terceros (GPL-3.0 de secondsky, MIT de likweitan) y aviso de modificación GPL en el frontmatter. Ver `LICENSES.md`. **Re-aplicarlo después de cada sync.** |
| `fix-dead-skill-links.mjs` | Quita menciones a skills que ABIX no distribuye (`sap-dependency-security`…) y al script `validate:mcp-security` del repo de origen. `--check` solo informa. **Re-aplicarlo después de cada sync.** |
| `apply-abix-blocks.mjs` | Bloques ABIX de pasos en las skills de terceros (core: cap-capire, ai-core, cloud-sdk-ai, hana-ml; tooling: abap-cloud, abap-cloud-migration, atc-cloudification, api-style, hana-cli; ui: las 4), keywords de api-style, hana-cli y las 4 de ui, secciones movidas a references (sapui5-cli), marca de núcleo de abap-cloud(-migration) y la sección "MCP Integration" de CAP. `--check` solo informa. **Re-aplicarlo después de cada sync.** |
| `gen-mcp-readonly-reference.mjs` | Regenera `sap-mcp-tools/references/01-readonly-tools.md` desde el `tools/list` real de la exposición readonly. Re-ejecutar si cambia @mcp-abap-adt/core (y después `add-reference-tocs.mjs tooling`). |
| `add-reference-tocs.mjs` | Índice (`## Contents`, entre marcas `abix:toc`) en las references de más de 100 líneas que no tienen uno. Uso: `node evals/add-reference-tocs.mjs core`. **Re-aplicarlo después de cada sync.** |
| `measure-selection.mjs <cat…>` | Sobre los ~2200 mensajes reales del chat: cuántas veces se elige cada skill de las categorías pedidas, coselección y palabras que la disparan. Detecta selección con ruido. |
| `measure-references.mjs [--base <commit app>]` | References pegadas por mensaje real con el selector de un commit vs el actual (y cuáles se agregan). |
| `measure-tokens.mjs --app <commit> --skills <commit> [--modulo FI]` | Tokens de skills por sesión real (1er mensaje, skills nuevas, relectura de caché) entre una versión publicada y la actual. Con `--modulo` mide también las skills que agrega el módulo del workspace (casi todos los workspaces tienen uno). |
| `measure-context-skills.mjs [--desde fecha]` | ¿Estaba la skill cuando hizo falta? Turnos reales en que el modelo escribió `.abap` o CDS, y si sap-abap / sap-abap-cds estaban cargadas: v1.0.24, solo mensaje, + respuesta anterior y la app actual (+ archivos tocados en el turno anterior). |
| `measure-evidence-skills.mjs [--desde fecha] [--ejemplos N]` | Skills técnicas por evidencia de trabajo: turnos reales en que el modelo **leyó o escribió** ABAP/CDS (archivos o tools MCP de fuente) y si sap-abap / sap-abap-cds estaban. Compara señales (mensaje, archivos tocados, tools MCP del turno anterior, fuentes del workspace, objetos nombrados, fuente de verdad) y la función real `skillsFromWorkContext`; mide inyecciones sin uso en la sesión. |
| `measure-evidence-all-skills.mjs [--skill x] [--ejemplos N]` | Evidencia de trabajo para **todas** las skills, desde los transcripts del CLI (`~/.claude/projects/<repo>/*.jsonl`, guardan los argumentos de cada tool y las skills inyectadas). "Hizo falta" = archivos del tipo, tools propias, código con sus APIs (FP_JOB_OPEN, CL_FDT_, BAPIs), tablas del módulo consultadas por SQL/GetTable (diccionario tabla → skill funcional) o lectura de archivos de la skill. Variantes: mensaje, app actual, turno anterior (P), tablas en el mensaje, workspace, módulo del workspace. Informa costo en tokens y tablas sin mapear. |
| `simulate-references.mjs "pedido" … [--cats …]` | Para pedidos de ejemplo: skills elegidas y references pegadas o al índice. Probar pedidos en español al revisar una skill. |
| `check-abix-drift.mjs` | Control de desfase app ↔ lo que el modelo sabe de ABIX: comandos (chatStore), botones ▶ (ChatView), tipos del Check y del Deploy, contra el bloque `ABIX_COMMANDS_SECTION` y la skill `abix-studio`. Sale con 1 si falta algo. **Correrlo antes de publicar la app o la skill.** |
| `run-ab.mjs` | A/B versión publicada (app + skills de git, `--base`/`--app-base`, por defecto HEAD) contra el árbol de trabajo, incluido el bloque del CLAUDE.md (cada variante en su directorio). Casos en `cases-abix.json` (`--cases-file`). Necesita SAP conectado. |
| `regrade-ab.mjs [carpeta]` | Recalifica una corrida de `run-ab.mjs` con los checks actuales, sin volver a llamar al modelo. |
| `measure-abix-awareness.mjs [--desde AAAA-MM-DD]` | Sobre los chats reales: cuántas veces correspondía sugerir un comando de ABIX y el modelo lo hizo, y respuestas que mandan a SAP GUI lo que hace ABIX. Línea base: `results/abix-awareness-2026-12-05.md`. |
| `lib-selection.mjs` | Utilidades de los cuatro anteriores: compilan el `skillSelection.ts` real (árbol de trabajo o un commit) y leen las sesiones de `C:\dev\sap-cockpit\.claude\chat-sessions` (`ABIX_SESSIONS`). |
| `add-cases-batch2.mjs` | Cómo se agregó el lote 2 de casos (idempotente). |
| `audit-sql-columns.mjs` | Verifica las consultas SQL de una skill contra el diccionario real (DD02L/DD03L): tablas y campos inexistentes, y alias con punto (`A.CAMPO`; el SQL libre de ADT exige `A~CAMPO`). |
| `fix-ession-corruption.mjs` | Detecta y propone la reconstrucción de nombres de campo corrompidos con "ESSION" (defecto del texto original de may-2026). **Solo propone**: la revisión manual mostró ~25% de propuestas erróneas aun con un único candidato. |
| `run-skill-queries.mjs` | EJECUTA las consultas de un `.md` contra el sistema conectado, con valores de prueba que se pasan aparte (nunca quedan en la skill). Atrapa lo que el diccionario no ve: alias con punto, tipos incompatibles (p. ej. `MATID` RAW16 vs CHAR22 en EWM). |
| `sync-descriptions-source.mjs` / `snapshot-descriptions.mjs` | Regenera la fuente de descripciones desde los `SKILL.md` / compara descripciones parseadas antes y después de reformatear. |
| `regrade.mjs` | Recalifica una corrida guardada con los checks actuales, sin volver a llamar al modelo. |
| `check-cases.mjs` | Valida que las regex de `cases.json` compilen y no estén dañadas. **Agregar o editar casos siempre desde un archivo**, nunca por la terminal: por la terminal se pierden las barras (`\s` → `s`, `\b` → control) y un check "no debe" dañado pasa siempre. |

```bash
node evals/run-evals.mjs                         # variantes antes,ahora; todos los casos
node evals/run-evals.mjs --variants ahora        # solo la configuración actual
node evals/run-evals.mjs --cases id1,id2 --runs 2
node evals/run-evals.mjs --dry                   # muestra qué skills/references irían, sin llamar al modelo
node evals/audit-mcp-tool-names.mjs
```

## Variantes

| Variante | Qué recibe el modelo |
|---|---|
| `antes` | Selección y corte de 8000 caracteres como estaban hasta nov-2026; `sap-abap`/`sap-clean-core` de `HEAD`. |
| `refs` | Selección nueva + references relevantes pegadas (sin índice). |
| `ahora` | Lo que hace ABIX hoy: selección nueva + references relevantes pegadas + índice del resto. |
| `nativo` | Sin inyección de ABIX: solo la vía nativa del CLI (descripciones + tool `Skill`). |
| `sin` | Sin skills (línea base del modelo). |

## Casos (`cases.json`)

Cada caso: `prompt`, `origen` (chat o error real), `verify` (cómo se verificó la respuesta correcta) y
`checks`. Tipos de check: `must` / `mustNot` (regex sobre TODO el texto que ve el usuario),
`codeMust` / `codeMustNot` (regex solo sobre los bloques de código: explicar un error no cuenta como
cometerlo), `maxCodeLine` (largo máximo de línea en bloques de código), `skillsMust` / `skillsNot`
(qué skills seleccionó ABIX). `noSap: true` corre el caso sin MCP; `module: "FI"` simula un workspace
de ese módulo. `ABIX_SKILLS_DIR=<carpeta>` usa otra carpeta de skills (p. ej. para probar una skill
funcional que no está activa en el repo de trabajo).

**Los datos de sistema se verificaron en S4T** (S/4HANA 2023 FPS03, mandante 400). Contra otro
sistema, re-verificar los casos con `verify` de tipo customizing (sociedad, clases de documento, tablas Z).

## Resultados de referencia (nov-2026, Sonnet, S4T)

| Medición | Resultado |
|---|---|
| Selección vieja vs nueva (10 casos) | 55% → 100% |
| Vía nativa sola vs inyección ABIX | 55% vs 100% (el modelo abrió skills en 2 de 10 casos) |
| References: solo índice vs híbrido | 92% vs 100% (0 `Read` en 13 casos con solo índice) |
| Banco completo, 30 casos, variante `ahora` (30-nov-2026) | 100% |
| sap-fi-accounting 2.0 (3 casos sin SAP, 2 corridas): sin skill / vieja / nueva | 89% / 89% / 100% |
| sap-abap 2.5 con núcleo de 6,6K (marca `abix:fin-nucleo`) vs 17,8K completo, 13 casos ABAP comparables (30-nov-2026, S4T mandante 110) | sin diferencias; `sql-line-255` 67% → 100% (2/2) tras la regla de partir consultas |

Ojo al leer un 100%: varios casos del lote 2 (ACDOCA, MATDOC, VBAK…) el modelo ya los sabe sin
skills; sirven para detectar retrocesos, no para medir aporte. Los que discriminan son los de API
liberada, references, selección de skills y datos reales del sistema. Para medir aporte de una
skill nueva, agregar casos donde `sin` falle y compararlo contra `ahora`.

Conclusión de diseño: **modelo híbrido** — ABIX elige e inyecta lo esencial; la vía nativa
(descripciones, índice de references, `.agents/skills` para Codex) es una capa complementaria.
