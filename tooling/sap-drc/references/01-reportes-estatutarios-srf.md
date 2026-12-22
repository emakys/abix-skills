# 01 · Reportes estatutarios (ACR / SRF)

<!-- abix:toc -->
## Contents

- Qué es SRF
- Modelo de una definición ✅
- Tablas de la definición ✅
- Ejecuciones, documentos y log ✅
- Estados de una ejecución ✅
- SQL de diagnóstico ✅
- Cómo diagnosticar una ejecución
- Extensibilidad
- BAdIs del framework ✅
- Volumen y mantenimiento
<!-- /abix:toc -->

## Qué es SRF

**SRF (Statutory Reporting Framework)** es el motor de los reportes estatutarios de DRC (lo que antes se vendía como *Advanced Compliance Reporting*, ACR). SAP entrega por país **categorías** y **reportes** ya definidos (declaraciones de IVA, retenciones, medios magnéticos, libros…). Cada reporte extrae datos con **consultas** (casi siempre CDS), los vuelca en uno o más **documentos** de salida según un **esquema**, y cada ejecución deja estado, archivos y log.

Paquetes ✅: `GLO_GEN_SRF_RUNTIME`, `GLO_GEN_SRF_AUTHORING`, `GLO_GEN_SRF_GENERATOR`, `GLO_GEN_SRF_CONFIG`.

## Modelo de una definición ✅

```
Categoría (SRF_REP_CAT: REP_CAT_ID, LAND1)
 └─ Reporte (SRF_REPORT: REPORT_ID + REPORT_VERSION, PROGRAM_NAME generado)
     ├─ Consultas (SRF_QUERY: QUERY_ID → VIEW_NAME CDS | CLASS_NAME+METHOD_NAME | BEX_QUERY_NAME)
     ├─ Documentos (SRF_DOCUMENT: DOCUMENT_ID, DOCUMENT_FORMAT, SCHEMA_ID, FORM_TEMPLATE)
     │    └─ Esquema (SRF_SCHEMA: SCHEMA_ID + versión, FILE_CONTENT = el XSD/plantilla)
     └─ Mapeo (SRF_MAPPING: elemento del esquema ← origen)
```

`REPORT_VERSION` de las definiciones entregadas es `ACT` (activa) ✅.

## Tablas de la definición ✅

| Tabla | Campos clave | Para qué |
|---|---|---|
| `SRF_REP_CAT` / `SRF_REP_CAT_T` (texto `REP_CAT_NAME`) | `REP_CAT_ID`, `LAND1`, `TEMPLATE_TYPE`, `SWITCH_ID`, `TOGGLE_ID` | Categoría por país; puede depender de un switch o toggle |
| `SRF_REPORT` / `SRF_REPORT_T` (texto `NAME`) | `REPORT_ID`, `REPORT_VERSION`, `REP_CAT_ID`, `EXTENDED_REP_ID`, `PROGRAM_NAME`, `STRICT_MODE` | Reporte; `EXTENDED_REP_ID` = reporte que extiende |
| `SRF_QUERY` / `SRF_QUERY_T` | `QUERY_ID`, `QUERY_SOURCE_TYPE`, `VIEW_NAME`, `BEX_QUERY_NAME`, `CLASS_NAME`, `METHOD_NAME` | De dónde salen los datos |
| `SRF_QUERY_PAR`, `SRF_QUERY_FILTER`, `SRF_QUERY_SORT` | — | Parámetros, filtros y orden de cada consulta |
| `SRF_DOCUMENT` / `SRF_DOCUMENT_T` | `DOCUMENT_ID`, `DOCUMENT_FORMAT`, `SCHEMA_ID`, `FORM_TEMPLATE`, `OUTPUT_TYPE`, `SPLIT_QUERY_ID` | Archivos de salida; `FORM_TEMPLATE` = Adobe Form si es PDF |
| `SRF_SCHEMA` / `SRF_SCHEMA_T` | `SCHEMA_ID`, `SCHEMA_VERSION`, `SOURCE_FILENAME`, `FILE_CONTENT` | El esquema legal (XSD) contra el que se valida la salida |
| `SRF_MAPPING` | `DOCUMENT_ID`, `ELEMENT_ID`, `SOURCE_TYPE_S`, `QUERY_ID_S`, `COLUMN_NAME_S`, `VALUE_S`, `LOOP_QUERY_ID` | Qué alimenta cada elemento |
| `SRF_REP_PAR`, `SRF_REP_VARIANT` | — | Parámetros y variantes del reporte |
| `SRF_RPG_ENT`, `SRF_RPG_ENT_T` | `REPORTING_ENTITY` | Entidad de reporting (agrupa sociedades) |

**Tipo de consulta** (`SRF_QUERY.QUERY_SOURCE_TYPE`) ✅: vacío = otros orígenes (CDS en `VIEW_NAME`), `S` = método de clase estándar, `I` = método de clase personalizado, `R` = función de formateo estándar, `G` = función de formateo personalizada, `L` = biblioteca reusable personalizada.

**Origen de un elemento mapeado** (`SRF_MAPPING.SOURCE_TYPE_S`) ✅: `QRY` columna de consulta, `LIT` literal, `SYS` campo de sistema, `CFG` parámetro de configuración de la entidad de reporting, `PAR` parámetro del reporte, `MAN` entrada manual después de generar, `FUN` función en línea.

**Formato de documento** (`SRF_DOCUMENT.DOCUMENT_FORMAT`) ✅: `XML`, `TXT` (plano), `ALV`, `XBRL`, `PDF`.

> `COLUMN_NAME_S` a veces es un ID técnico (`GlBfhyJl7jUgYOpv1azrfm`) y no un nombre de campo: es la columna de una consulta generada (función o formateo). Para saber qué es, mira la consulta (`QUERY_ID_S`) en `SRF_QUERY`.

## Ejecuciones, documentos y log ✅

| Tabla | Campos clave | Contenido |
|---|---|---|
| `SRF_REP_RUN` | `REPORT_RUN_ID`, `REPORTING_ENTITY`, `REP_CAT_ID`, `REPORT_ID`, `REPORT_RUN_STATUS`, `REPORT_RUN_TYPE`, `CREATED_BY`, `CREATED_ON`, `SUBMITTED_ON`, `JOB_NAME`, `DB_KEY` | Una ejecución (nodo raíz BOPF) |
| `SRF_REP_RUN_DOC` | `PARENT_KEY` → `SRF_REP_RUN.DB_KEY`, `DOCUMENT_ID`, `STATUS`, `FILE_ID`, `NUM_QUERIES`, `LOG_HANDLE`, `JOB_NAME` | Cada documento generado |
| `SRF_REP_RUN_LOG` | `PARENT_KEY` → ejecución, `STATUS`, `TIMESTAMP`, `MSGTY`, `MSGID`, `MSGNO`, `MSGV1-4`, `MESSAGE`, `MESSAGE_LONG_TEXT` | Log por cambio de estado |
| `SRF_REP_RUN_PAR` | — | Parámetros con que se ejecutó |
| `SRF_REP_RUN_DATA` | — | Datos intermedios: **crece mucho**, vigilar volumen y particionamiento |
| `SRF_REP_RUN_ACNT`, `_CRSP`, `_DLOG`, `_DMLG` | — | Cuentas, correspondencia, logs de datos |

Relación ✅: `SRF_REP_RUN.DB_KEY` = `PARENT_KEY` de `SRF_REP_RUN_DOC` y de `SRF_REP_RUN_LOG` (claves BOPF de 32 caracteres). El `ROOT_KEY` de esas tablas **no** es la ejecución: apunta a un nodo superior (la actividad de reporting); no lo uses para unir.

## Estados de una ejecución ✅

Dominio de `SRF_REPORT_RUN_STATUS` (texto en `DD07T`):

| Grupo | Códigos |
|---|---|
| Generación | `NOS` no iniciado · `SCH` programado · `GOD` en proceso · `GEN` creado correctamente · `GWW` con advertencias · `GWE` con errores · `GEF` la generación no es posible · `CAN` cancelado |
| Envío a la autoridad | `SUI` envío iniciado · `STG` presentado · `SFV` enviado para verificación · `SOK` aceptado · `SDE` rechazado · `SGF` error de presentación · `SUN` estado desconocido · `SNR` presentación no requerida · `PST` enviado parcialmente · `SBC` envío cancelado |
| Verificación | `VEI` iniciada · `VOK` verificada · `VPA` parcial · `VDE` error · `VGF` fallo |
| Otros | `DNR` declaración no requerida · `CPA` contenido aceptado parcialmente · `RFA` redirigido · `RRQ` es preciso redirigir |

## SQL de diagnóstico ✅

```sql
-- ejecuciones con problema, por reporte
SELECT REPORT_ID, REPORT_RUN_STATUS, COUNT(*) AS N FROM SRF_REP_RUN GROUP BY REPORT_ID, REPORT_RUN_STATUS

-- una ejecución concreta (el número visible es REPORT_RUN_ID)
SELECT DB_KEY, REPORT_ID, REPORTING_ENTITY, REPORT_RUN_STATUS, CREATED_BY, CREATED_ON FROM SRF_REP_RUN WHERE REPORT_RUN_ID = '00000003' AND REPORT_ID = 'US_WHT_1099G_V0'

-- su log (DB_KEY de la consulta anterior)
SELECT STATUS, MSGTY, MSGID, MSGNO, MSGV1, MSGV2, MESSAGE FROM SRF_REP_RUN_LOG WHERE PARENT_KEY = '<DB_KEY>'

-- texto del mensaje
SELECT TEXT FROM T100 WHERE SPRSL = 'S' AND ARBGB = 'SRF_RUNTIME' AND MSGNR = '031'

-- definición: consultas y documentos de un reporte
SELECT QUERY_ID, QUERY_SOURCE_TYPE, VIEW_NAME, CLASS_NAME, METHOD_NAME FROM SRF_QUERY WHERE REPORT_ID = 'CO_DIAN_1001_V10'
SELECT DOCUMENT_ID, DOCUMENT_FORMAT, SCHEMA_ID, FORM_TEMPLATE FROM SRF_DOCUMENT WHERE REPORT_ID = 'CO_DIAN_1001_V10'

-- qué alimenta cada elemento de un documento
SELECT ELEMENT_ID, SOURCE_TYPE_S, QUERY_ID_S, COLUMN_NAME_S, VALUE_S FROM SRF_MAPPING WHERE REPORT_ID = 'CO_DIAN_1001_V10' AND DOCUMENT_ID = 'DIAN_1001_V10'
```

`MESSAGE` suele venir vacío: arma el texto con `T100` y reemplaza `&`/`&1`… por `MSGV1-4`.

## Cómo diagnosticar una ejecución

1. **Ejecución**: reporte, versión, entidad, estado, quién y cuándo (`SRF_REP_RUN`).
2. **Log**: lee **todo** el log en orden de `TIMESTAMP`, no solo los `MSGTY = 'E'`. ⚠️ El tipo no es fiable, en ningún sentido ✅: `SRF_RUNTIME 013` "Generación de documentos iniciada" se registra con `MSGTY = 'E'` y es un hito; `7Q 702` "No se ha seleccionado ningún registro" se registra con `MSGTY = 'I'` y es la causa del `GEF`. Juzga por el texto y por el estado (`STATUS`) de cada línea. Mensajes frecuentes ✅:
   - `SRF_RUNTIME 013` "Generación de documentos iniciada" / `015` "Generación finalizada" → hitos, no errores
   - `SRF_RUNTIME 030` "No hay valores para parámetro informe obligatorio &1 en ejec. informe &2" → falta un parámetro obligatorio
   - `SRF_RUNTIME 012` "En este sistema no está configurado el envío de archivos" → conectividad con la autoridad (`references/06`)
   - `SRF_RUNTIME 031` "El documento & no se ha podido generar" → mira los mensajes de error que lo acompañan
   - `SRF_RUNTIME 039` "& corrsp. documento no se puede garantizar" → advertencia de correspondencia; no impide generar
   - `SRF_RUNTIME 014` "Documento & creado" → informativo
   - `7Q 702` "No se ha seleccionado ningún registro" → la consulta no trajo datos (período, sociedad, entidad, configuración)
   - `ID_WT 178` "No se ha actualizado el NIF para el socio comercial &1" → dato maestro del socio (número fiscal)
3. **Documentos**: cuál falló (`SRF_REP_RUN_DOC.STATUS`), cuántas consultas corrió.
4. **Definición**: si el error apunta a un campo, ubica en `SRF_MAPPING` qué consulta lo alimenta y lee esa CDS (`ReadDdl`) para ver de qué tabla y campo sale.
5. **Causa**: dato maestro / configuración del país / período sin datos / definición del reporte / código propio (BAdI o consulta personalizada).
6. **Dónde se corrige**: dato maestro (BP), configuración del país, o extensión (ver abajo). Nunca un `UPDATE` sobre tablas SRF.

## Extensibilidad

Orden de preferencia:

1. **Configuración**: parámetros de la entidad de reporting (`CFG`), parámetros y variantes del reporte, customizing del país (Colombia: `references/02`).
2. **Campo que falta**: una **CDS propia** que lea el dato, más una consulta personalizada en la definición del reporte (tipo `I`/`G`/`L`) mapeada al elemento del esquema. La definición se mantiene en las apps Fiori de DRC para definir reportes. Las CDS de SAP (`C_*`, `I_*`) **no se modifican**; si hace falta, se extienden según la regla de extensibilidad de la versión.
3. **Lógica en eventos**: BAdIs del framework (abajo).
4. **Validar contra el esquema legal**: el XSD vigente está en `SRF_SCHEMA.FILE_CONTENT` (`SCHEMA_ID` en `SRF_DOCUMENT`). Úsalo para revisar la estructura de un archivo generado. La validación formal la hace SAP al generar.

En ABIX la CDS y la clase se escriben en el repositorio y se despliegan con el botón. La definición del reporte y la implementación de BAdI (SE19) se hacen fuera de ABIX.

## BAdIs del framework ✅

| BAdI | Spot | Interfaz | Método | Cuándo |
|---|---|---|---|---|
| `SRF_BEFORE_GEN` | `ES_SRF_EVENTS` | `IF_SRF_EVENT_BEFORE_GEN_CE` | `EXECUTE_CHECK` | Antes de generar: decidir qué documentos generar, agregar mensajes |
| `SRF_QUERY_EXECUTION` | `ES_SRF_EVENTS` | `IF_SRF_EVENT_QUERY_EXECUTIO_CE` | `EXECUTE_CHECK` | Al ejecutar las consultas |
| `SRF_REP_PAR_CHECKER` | `ES_SRF_EVENTS` | `IF_SRF_EVENT_REP_PAR_CHECKE_CE` | `EXECUTE_CHECK` | Validar los parámetros del reporte |
| `SRF_REP_PAR_DEF_VAL` / `SRF_REP_PAR_PROP` | `ES_SRF_EVENTS` | `IF_SRF_EVENT_REP_PAR_DEF_VA_CE` / `…_PROP_CE` | — | Valores por defecto y propiedades de parámetros |
| `SRF_DOC_LOG` | `ES_SRF_EVENTS` | `IF_SRF_EVENT_DOC_LOG_CE` | `MODIFY` | Ajustar el log del documento |
| `SRF_BEFORE_ACTION`, `SRF_AFTER_COMM_RESPONSE` | `ES_SRF_EVENTS` | `IF_SRF_EVENT_BEFORE_ACTION_CE`, `IF_SRF_EVENT_AFTER_COMM_RES_CE` | — | Antes de una acción / tras la respuesta de la autoridad |
| `SRF_QUERY_FILTER_FOR_ANALYTICS` | `ES_SRF_EVENTS` | `IF_SRF_EVENT_QRY_FLT_4_ANA_CE` | — | Filtros de las consultas analíticas |
| `SRF_REP_RUN_AFT_STATUS_CHANGE`, `SRF_REPORT_RUN_ON_DELETE` | `ES_SRF_REPORT_RUN` | `IF_SRF_REP_RUN_AFT_STATUS_CHNG`, `IF_SRF_REP_RUN_ON_DELETE` | — | Reaccionar a cambios de estado / borrado |
| `SRF_RPG_ACT_*` | `ES_SRF_RPG_ACTIVITY` | `IF_SRF_RPG_ACT_*` | — | Actividades de reporting (calendario de cumplimiento) |
| `SRF_OUTPUT_MANAGEMENT`, `SRF_ATTACHMENT_SERVICE`, `SRF_ARCHIVE`, `SRF_SCHEMA_PROPERTIES`, `SRF_UTILITIES` | spots propios | `IF_SRF_OUTPUT_MANAGEMENT`, … | — | Salida, adjuntos, archivado, esquema |

Firma verificada de `SRF_BEFORE_GEN` ✅:

```abap
METHODS execute_check
  IMPORTING iv_key             TYPE srf_report_run_key
            it_doc_detail      TYPE gtt_doc_detail        " document_id, document_format, document_name
  CHANGING  ct_doc_to_generate TYPE gtt_doc_to_generate   " document_id, generation_mode
            ct_messages        TYPE tdt_bd_sls_message
  RAISING   cx_ble_runtime_error.
```

`SRF_BEFORE_GEN` se filtra por `REPORT_ID` ✅ (la implementación aplica al reporte que pongas en el filtro). Para las demás, lee la interfaz con `ReadInterface` y los filtros en `BADI_FILTER` antes de escribir la clase, o usa `/drc badi <BAdI> <necesidad>`.

## Volumen y mantenimiento

- `SRF_REP_RUN_DATA` guarda datos intermedios de cada ejecución: en sistemas grandes crece rápido. Revisa particionamiento (`SRF_PARTITION`) y el borrado o archivado de ejecuciones viejas (`SRF_TASK_CLEANER`, BAdI `SRF_ARCHIVE`).
- Transacciones verificadas ✅: `SRF_TASK_CLEANER`, `SRF_RPGENT_CONFIG` (entidades de reporting), `SRF_SUBMIT_PROGRAM`, `SRF_WRAPPER_DSP_DATA`, `SRF_RTST_DASHBOARD` / `SRF_RTST_RUN` (pruebas de regresión de reportes). La ejecución y la definición del día a día se hacen en apps Fiori.
