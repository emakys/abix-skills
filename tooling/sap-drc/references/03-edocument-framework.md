# 03 · eDocument: el framework

<!-- abix:toc -->
## Contents

- Conceptos ✅
- Flujo de un eDocument
- Tablas ✅
- Estados ✅
- Transacciones ✅
- SQL de diagnóstico ✅
- Orden de diagnóstico de un eDocument
<!-- /abix:toc -->

Componente SAP: `CA-GTF-CSC-EDO` (y uno por país, p. ej. `CA-GTF-CSC-EDO-CO`). Paquetes ✅: `GLO-EDO` (núcleo) y `GLO-EDO-<país>` (`GLO-EDO-CO`, `GLO-EDO-CO-UBL-21`, `GLO-EDO-CO-FICAINV`…).

## Conceptos ✅

| Concepto | Dónde | Ejemplos |
|---|---|---|
| **Tipo de fuente** (`SOURCE_TYPE`) | `EDOSRCTYPE` | `SD_INVOICE`, `FI_INVOICE`, `CI_DOCUM` (documento de facturación convergente, FI-CA), `STLMT_INV` (liquidación administrativa), `SRC_FILE` (fichero fuente de entrada: documentos recibidos). Texto en `EDOSRCTYPET` |
| **Proceso** (`PROCESS`) | `EDOPROCESS` (+ `REF_PROCESS`, `SERVICE`) | Colombia: `COINV`, `COSUPPORT`, `COPAYROLL`, `COINVINC`, `COCONT`, `COINVBS` |
| **Tipo de eDocument** (`EDOC_TYPE`) | `EDOTYPE` / `EDOTYPET` (`SPRAS`, `DESCRIPTION`) | `CO_INV`, `CO_CRE`, `CO_DEB`, `CO_SUPPORT`, `CO_PAYROLL`… |
| **Interfaz** (`INTERFACE_ID`) | `EDOINT` (`INTERFACE_DIR`, `SOA_SERVICE_NAME`) | `CO_INVOICE_TRANSM`, `CO_GET_STATUS_REQUEST`… |
| **Clase de mapeo** | `EDOMAPCLASSDET` (proceso + versión + interfaz + tipo + fuente → `MAPPING_CLASS`) | `CL_EDOC_MAP_CO_SD_UBL_21` |
| **Clase de eDocument** (`EDOCUMENT_CLASS`) | campo de `EDOCUMENT` | Clase de país que maneja el documento (`CL_EDOCUMENT_CO`, `CL_EDOCUMENT_CO_UBL_21`) |
| **Activación** | `EDOCOMPANYACTIV` (`BUKRS`, `SOURCE_TYPE`, `ACTIVE`) | Qué sociedades generan eDocuments y desde qué fuente |
| **Variante de numeración** (`VARKEY`) | tablas del país | En Colombia une el eDocument con la resolución DIAN |
| **Servicio de comunicación** (`EDOPROCESS.SERVICE`) | dominio `EDOC_COM_SERVICE` | vacío = sin servicio en la nube (SOAP propio, AIF o PI), `D` = edición en la nube integración estándar, `X` = edición en la nube con escenarios de cambio Peppol o por país |

## Flujo de un eDocument

1. Se contabiliza el documento fuente (factura SD, factura FI, nómina…).
2. Si la sociedad está activa para ese tipo de fuente (`EDOCOMPANYACTIV`) y el documento es relevante (lógica del país + `EDOC_ADAPTOR~IS_RELEVANT`), se crea el eDocument (`EDOCUMENT`, estado inicial del proceso, p. ej. `CREATED`).
3. Se determina el tipo (`EDOC_TYPE`; ajustable con `EDOC_ADAPTOR~CHANGE_EDOCUMENT_TYPE`).
4. Al enviarlo (acción del cockpit o job), la **clase de mapeo** de `EDOMAPCLASSDET` arma el mensaje (estructura del proxy) y `EDOC_ADAPTOR~SET_OUTPUT_DATA` permite ajustarlo.
5. El **conector** (`CL_EDOC_INTF_CONN_<país>`, o `_CI` con Integration Suite) lo envía por proxy SOAP (`references/06`).
6. La respuesta cambia el estado; cada cambio queda en `EDOCUMENTHISTORY` y los XML enviados y recibidos en `EDOCUMENTFILE`.
7. Si el estado necesita acción del usuario, `METASTATUS = '0003'`.

## Tablas ✅

| Tabla | Campos clave | Contenido |
|---|---|---|
| `EDOCUMENT` | `EDOC_GUID`, `SEQ_NO`, `BUKRS`, `LAND`, `SOURCE_TYPE`, `SOURCE_KEY`, `EDOC_TYPE`, `PROCESS`, `PROCESS_VERSION`, `PROC_STATUS`, `LAST_PROCSTEP`, `ERROR_FLAG`, `CONTINGENCY`, `METASTATUS`, `INTERFACE_ID`, `INTERFACE_TYPE`, `EDOCUMENT_CLASS`, `FILE_GUID`, `RESPONSE_CODE`, `POSTING_DATE`, `CREATE_DATE` | Cabecera y estado actual |
| `EDOCUMENTHISTORY` | Mismos campos + `SEQ_NO` | Una fila por cambio de estado |
| `EDOCUMENTFILE` | `FILE_GUID`, `EDOC_GUID`, `SEQ_NO`, `FILE_TYPE`, `FILE_NAME`, `FRM_VERSION`, `FILE_RAW` (binario), `CREATE_DATE`, `CREATE_TIME` | XML enviados y recibidos |
| `EDOCOMPANYACTIV` | `BUKRS`, `SOURCE_TYPE`, `ACTIVE` | Activación |
| `EDOPROCESS`, `EDOPROCESST` | `PROCESS`, `REF_PROCESS`, `SERVICE` | Procesos |
| `EDOPROCSTAT`, `EDOPROCSTATT` | `PROCESS`, `PROC_STATUS`, `DESCRIPTION`, `SPRAS` | Estados posibles de cada proceso |
| `EDOMAPCLASSDET` | `PROCESS`, `VERSION`, `INTERFACE_ID`, `EDOC_TYPE`, `SOURCE_TYPE`, `MAPPING_CLASS` | Qué clase arma cada mensaje |
| `EDOINT`, `EDOINTT` | `INTERFACE_ID`, `INTERFACE_DIR`, `SOA_SERVICE_NAME` | Interfaces |
| `EDOMSGHISTORY`, `EDOMSGSTATUS`, `EDOMSGDATA` | — | Mensajes intercambiados (escenarios de mensajería) |

`SOURCE_KEY` es la clave del documento fuente concatenada; su composición depende del tipo de fuente. Búscala con `LIKE '%<número>%'` y confirma con el `SOURCE_TYPE`.

## Estados ✅

- `PROC_STATUS`: **código propio de cada proceso**. Su lista y texto están en `EDOPROCSTATT` (`PROCESS`, `PROC_STATUS`, `DESCRIPTION`, `SPRAS`). Estados de Colombia: `references/05`.
- `METASTATUS` (dominio fijo): `0001` concluido · `0002` en tratamiento · `0003` acción necesaria.
- `ERROR_FLAG`: el último paso terminó con error.
- `CONTINGENCY`: el documento va por contingencia.

## Transacciones ✅

| Transacción | Para qué |
|---|---|
| `EDOC_COCKPIT` | Monitor y acciones (enviar, reenviar, cancelar, ver XML e historial) |
| `EDOC_SUMMARY` | Resumen de eDocuments (programa `EDOC_SUMMARY_REPORT`) |
| `EDOC_BACKGROUND` | Procesamiento en fondo (envíos y consultas de estado masivas) |
| País: `EDOC_CO_NUMBER` | Rangos de numeración de Colombia (`references/05`) |
| País: `EDOC_CO_INCACC`, `EDOC_CO_INCACK`, `EDOC_CO_INCREC`, `EDOC_CO_INCREJ` | Eventos sobre facturas recibidas de Colombia (`references/05`) |

La configuración se hace en SPRO, en la rama de Document and Reporting Compliance (dentro de las funciones generales de aplicación de los componentes multiaplicación; el texto exacto del menú depende del release). Desde ABIX no se ve SPRO: lee las tablas.

## SQL de diagnóstico ✅

```sql
-- panorama por país, proceso y estado
SELECT LAND, PROCESS, PROC_STATUS, COUNT(*) AS N FROM EDOCUMENT GROUP BY LAND, PROCESS, PROC_STATUS

-- los que piden acción
SELECT EDOC_GUID, BUKRS, PROCESS, EDOC_TYPE, PROC_STATUS, SOURCE_KEY FROM EDOCUMENT WHERE METASTATUS = '0003'

-- un documento fuente → su eDocument
SELECT EDOC_GUID, PROCESS, EDOC_TYPE, PROC_STATUS, ERROR_FLAG FROM EDOCUMENT WHERE BUKRS = 'CO01' AND SOURCE_KEY LIKE '%90001234%'

-- historial
SELECT SEQ_NO, PROC_STATUS, LAST_PROCSTEP, ERROR_FLAG, CHANGE_DATE, CHANGE_TIME FROM EDOCUMENTHISTORY WHERE EDOC_GUID = '<GUID>'

-- archivos (sin el binario)
SELECT FILE_GUID, SEQ_NO, FILE_TYPE, FILE_NAME, CREATE_DATE FROM EDOCUMENTFILE WHERE EDOC_GUID = '<GUID>'

-- texto de los estados del proceso
SELECT PROC_STATUS, DESCRIPTION FROM EDOPROCSTATT WHERE PROCESS = 'COINV' AND SPRAS = 'S'

-- activación
SELECT A~BUKRS, B~LAND1, A~SOURCE_TYPE, A~ACTIVE FROM EDOCOMPANYACTIV AS A INNER JOIN T001 AS B ON B~BUKRS = A~BUKRS
```

No leas `EDOCUMENTFILE.FILE_RAW` por SQL: es binario y pesado. El XML se ve en el cockpit.

## Orden de diagnóstico de un eDocument

1. **Estado** en `EDOCUMENT`: proceso, tipo, estado (texto en `EDOPROCSTATT`), `ERROR_FLAG`, `METASTATUS`, contingencia.
2. **Historial**: en qué paso falló (`EDOCUMENTHISTORY`, `LAST_PROCSTEP`).
3. **¿No existe el eDocument?** Activación (`EDOCOMPANYACTIV`) y relevancia (implementaciones de `EDOC_ADAPTOR~IS_RELEVANT`, `references/04`).
4. **Datos del documento fuente y maestros**: tercero (NIT, tipo de documento, dirección), impuestos, condiciones de precio, unidades. Es la causa de la mayoría de los rechazos de la autoridad.
5. **Mapeo**: qué clase armó el mensaje (`EDOMAPCLASSDET`) y si hay una implementación de `EDOC_ADAPTOR` que lo modifique: `SELECT BADI_IMPL, ENHNAME, ACTIVE FROM BADIIMPL_ENH WHERE BADI_NAME = 'EDOC_ADAPTOR'` ✅ y después `GetEnhancementImpl` con el `ENHNAME` para ver la clase y los filtros.
6. **Configuración del país**: numeración y resolución, contingencia (`references/05`).
7. **Comunicación**: estado `COMM_EXC` (excepción de comunicación) o sin respuesta → `references/06`.
