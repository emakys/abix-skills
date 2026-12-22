# 07 · El comando /drc de ABIX

<!-- abix:toc -->
## Contents

- Qué es
- Modos
- Qué lee ABIX en cada modo
- Cómo interpretar el expediente
- El informe que guarda ABIX
- Tareas programadas
- Límites
- Cuándo sugerir cada modo
<!-- /abix:toc -->

## Qué es

`/drc` es el comando del chat de ABIX para SAP DRC. **Solo lectura**: funciona en cualquier S/4HANA, incluido productivo. ABIX lee SAP por SQL con consultas fijas y verificadas, arma un **expediente** y te lo pasa en el prompt. Tú lo interpretas y respondes. **ABIX guarda tu respuesta** como informe en `src/{ws}/_drc/` y le agrega como anexo los datos que leyó. **No uses `Write`** para el informe: empieza tu respuesta con un título `# `.

Requisitos: workspace activo, SAP conectado y sistema S/4HANA con el framework SRF (`SRF_REP_RUN`). Si falta algo, ABIX responde sin llamarte.

## Modos

| Modo | Para qué | Informe |
|---|---|---|
| `/drc` · `/drc ayuda` | Ayuda (sin turno del modelo) | — |
| `/drc estado [país \| reporte \| entidad] [desde AAAA-MM-DD]` | Panorama: qué reportes se ejecutaron, en qué estado, cuáles fallaron; eDocuments | `_drc/estado-{fecha}[-alcance].md` |
| `/drc diagnosticar <reporte> [ejecución]` | Por qué falló una ejecución y dónde se corrige | `_drc/diagnostico-{reporte}-{ejecución}.md` |
| `/drc reporte <ID> [pregunta]` | Cómo arma SAP el formato; rastro de un campo | `_drc/reporte-{id}.md` |
| `/drc config [sociedad]` | Entidades, activación de eDocument, resoluciones DIAN, contingencia, formatos DIAN | `_drc/config-{fecha}[-sociedad].md` |
| `/drc badi <BAdI> [país] <necesidad>` | **Escribe** la clase de implementación en el repo (no en SAP) + guía de SE19 | clase `.clas.abap` + `.clas.xml` en el workspace y `_drc/se19-{badi}[-país].md` |

Alcance de `estado`: dos letras = país (categorías de `SRF_REP_CAT.LAND1`); con `*` = patrón de reporte (`CO_DIAN_*`); si coincide con una entidad de reporting (`SRF_RPG_ENT`), entidad; si no, ID de reporte exacto.

## Qué lee ABIX en cada modo

| Modo | Tablas |
|---|---|
| Todos | `CVERS` (S4CORE, SAP_BASIS), existencia de `SRF_REP_RUN` y `EDOCUMENT` |
| `estado` | `SRF_REP_RUN` (más recientes primero, hasta 300), `SRF_REPORT_T`, textos de estado (`DD07T`); `EDOCUMENT` agrupado por país, proceso y estado + `EDOPROCSTATT`; `METASTATUS = '0003'` |
| `diagnosticar` | Ejecución (`SRF_REP_RUN`), documentos (`SRF_REP_RUN_DOC`), log (`SRF_REP_RUN_LOG`) con texto de `T100` y variables sustituidas, parámetros (`SRF_REP_RUN_PAR`), otras ejecuciones del mismo reporte y parámetros de la última correcta, definición resumida; si el reporte es `CO_*`, configuración de Colombia |
| `reporte` | `SRF_REPORT` (versión `ACT`), `SRF_QUERY` + `_T`, `SRF_DOCUMENT`, `SRF_SCHEMA`, `SRF_MAPPING` (hasta 1500 filas), `SRF_REP_CAT` + `_T` |
| `config` | `SRF_RPG_CC_ASGN` + `SRF_RPG_ENT_T`, `EDOCOMPANYACTIV` ⨝ `T001`; si hay sociedades con país CO: `EDOCORANGES` (con días hasta el vencimiento), `EDOCONUMBER`, `EDOCONTCTR`, `DIAN_C_FORMATS` (últimos 3 años) |

## /drc badi (extender)

Único modo que escribe, y solo en el repositorio. Alcance: BAdIs `EDOC*`, `EDOCUMENT*`, `SRF*`.

1. **ABIX lee** (`BADI_MAIN`, `BADI_SPOT`, `BADI_FILTER`, `SEOCOMPO`, `BADIIMPL_ENH` ⨝ `BADI_IMPL` y, en eDocument, `EDOMAPCLASSDET` del país) y el **fuente real de la interfaz** (`ReadInterface` / `GetInterface`). Separa métodos obligatorios y opcionales (`DEFAULT IGNORE/FAIL` en el fuente) y las implementaciones del cliente (Z/Y) de las de SAP (`EI_*`: SAP implementa así sus conectores por país).
2. Si la BAdI tiene filtro `COUNTRY` y no se indicó país (ni se deduce del texto: "Colombia" → CO), ABIX lo pide antes del turno.
3. **Tú escribes** la clase (`Write`, par abapGit) con `INTERFACES <interfaz>.` y todos los métodos obligatorios con su nombre exacto, y respondes con la guía de SE19 (spot, implementación de enhancement y de BAdI, clase, filtro, paquete, orden, pasos y prueba). Si ya hay una implementación del cliente con el mismo filtro, propón extenderla en vez de crear otra.
4. **Gate de ABIX al terminar el turno**: revisa toda clase del workspace que declare la interfaz → todos los obligatorios presentes, ningún método inventado, `.clas.xml` presente, nombre Z/Y ≤ 30 igual al archivo, sin `COMMIT WORK` (los comentarios no cuentan). Agrega el resultado (✅ o la lista de problemas) a tu respuesta y al informe. Si falla, el usuario te pide la corrección.
5. El usuario despliega la clase con **🚀 Deploy** y crea la implementación en **SE19**: ABIX no crea objetos ENHO.

Filtros verificados: `EDOC_ADAPTOR` → `COUNTRY`, `GENERIC_FILTER`; `SRF_BEFORE_GEN` → `REPORT_ID`.

## Cómo interpretar el expediente

- **Log**: viene en orden de tiempo, con la columna *Hito*. Solo se marcan los hitos conocidos de la generación (`SRF_RUNTIME 013` "Generación de documentos iniciada", `014`, `015`), que SAP registra con tipo `E` y no son la causa. **Cualquier otro mensaje puede ser la causa aunque tenga tipo `I`**: `7Q 702` viene con `I` y es justo lo que hizo fallar la ejecución.
- **Sin documentos generados** + `GEF` = la ejecución se cortó antes de generar. Mira el último mensaje no informativo y los parámetros.
- **`7Q 702`** (no se seleccionó ningún registro): compara los parámetros (sociedad, período) con lo que esperaba el usuario; puedes contar movimientos con `GetSqlQuery` para confirmarlo.
- **Última ejecución correcta**: el expediente trae sus parámetros. Si son iguales a los de la fallida, la causa no son los parámetros sino los datos o la configuración en ese momento (p. ej. se contabilizó después).
- **Reporte que extiende a otro** (`EXTENDED_REP_ID`): las consultas sin vista ni clase son funciones de la definición; lo no definido viene de la base.
- **Columnas con ID técnico** en el mapeo (`GlBfhyJl7j…`): son columnas de funciones de la definición. Nómbralas así; no inventes su contenido.
- Para rastrear un campo: elemento → consulta → vista CDS (`ReadDdl` en REPO, `GetDdl` en SAP) → tabla base.

## El informe que guarda ABIX

`src/{ws}/_drc/<archivo>.md` = tu respuesta desde el primer `# ` + `## Anexo: datos leídos de SAP por ABIX` (las mismas tablas del expediente, con sistema y hora de lectura). No repitas en tu respuesta las tablas completas: ya van en el anexo. Si el usuario pide una versión distinta, vuelve a ejecutar el comando; no edites el informe a mano.

## Tareas programadas

En **Tareas** hay un paso `/drc` con dos modos: **estado** (alcance y fecha desde opcionales) y **config** (sociedad opcional). Cada corrida deja un informe con fecha: el historial queda en `_drc/`. La tarea necesita un perfil de conexión SAP. El paso solo cuenta como correcto si ABIX guardó el informe.

## Límites

- No escribe en SAP, no reprocesa ejecuciones ni eDocuments, no cambia definiciones de reportes (apps Fiori de DRC) y no crea implementaciones de BAdI (SE19). `badi` solo escribe la clase en el repositorio.
- No lee el contenido de los archivos generados (ni `SRF_REP_RUN_DOC.FILE_ID` ni `EDOCUMENTFILE.FILE_RAW`).
- Fase 1: el diagnóstico es de **reportes estatutarios**. Para un eDocument concreto, usa la guía de `references/03` y `05` con `GetSqlQuery`.
- No llega a SOAMANAGER, Integration Suite ni STRUST (`references/06`).

## Cuándo sugerir cada modo

| El usuario… | Sugiere |
|---|---|
| pregunta "cómo vamos" con los reportes legales o quiere un monitor | `/drc estado [país]` (y programarlo en Tareas) |
| dice que un reporte legal falló o salió con errores | `/drc diagnosticar <reporte> [ejecución]` |
| pregunta de dónde sale un dato de un formato o quiere extenderlo | `/drc reporte <ID> <pregunta>` |
| pregunta por resoluciones DIAN, contingencia o qué sociedades emiten eDocuments | `/drc config [sociedad]` |
| necesita ajustar el XML de un eDocument, campos propios o una validación antes de generar un reporte | `/drc badi <BAdI> [país] <necesidad>` |
