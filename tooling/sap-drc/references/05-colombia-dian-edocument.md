# 05 · Colombia: eDocument DIAN (UBL 2.1)

<!-- abix:toc -->
## Contents

- Procesos y tipos ✅
- Clases de Colombia ✅
- Clases de mapeo por mensaje ✅
- Estados del proceso COINV ✅
- Tablas de Colombia ✅
- Numeración autorizada (resolución DIAN) ✅
- Contingencia ✅
- Documentos recibidos y eventos (RADIAN) ✅
- Nómina electrónica ✅
- Diagnóstico de rechazos de la DIAN
- Normativa (fuera de SAP)
<!-- /abix:toc -->

Componente SAP: `CA-GTF-CSC-EDO-CO`. Paquetes ✅: `GLO-EDO-CO`, `GLO-EDO-CO-UBL-21`, `GLO-EDO-CO-FICAINV`.

## Procesos y tipos ✅

| Proceso | Para qué | Tipos (`EDOC_TYPE`, texto de `EDOTYPET`) |
|---|---|---|
| `COINV` | Factura electrónica de venta y sus notas | `CO_INV` eInvoice, `CO_CRE` abono (nota crédito), `CO_DEB` nota de cargo (nota débito) |
| `COSUPPORT` | Documento soporte en adquisiciones a no obligados a facturar | `CO_SUPPORT` documento soporte, `CO_SUP_ADJ` nota de ajuste |
| `COCONT` | Contingencia | `CO_CONTIN`, `CO_CONTCR`, `CO_CONTDE` |
| `COPAYROLL` | Nómina electrónica | `CO_PAYROLL` |
| `COINVINC` | Facturas recibidas y sus eventos | `CO_INCINV`, `CO_INCCRE`, `CO_INCDEB`, `CO_INCACK`, `CO_INCREC`, `CO_INCACC`, `CO_INCREJ` |
| `COINVBS` | Variante básica (`REF_PROCESS = BASIC`) | — |

Tipos de fuente que usa Colombia: `SD_INVOICE`, `FI_INVOICE`, `CI_DOCUM` (facturación convergente FI-CA), `STLMT_INV` (liquidaciones, solo `COINV`), `SRC_FILE` (recibidos).

## Clases de Colombia ✅

| Clase | Rol |
|---|---|
| `CL_EDOCUMENT_CO`, `CL_EDOCUMENT_CO_UBL_21` | Clase de eDocument del país (lógica del proceso) |
| `CL_EDOC_MAP_CO_SD_UBL_21`, `CL_EDOC_MAP_CO_FI_UBL_21`, `CL_EDOC_MAP_CO_STLMT_UBL_21`, `CL_EDOC_CICO_MAPPER` | Mapeo de factura y notas por tipo de fuente (SD, FI, liquidación, facturación convergente) |
| `CL_EDOC_MAP_CO_UBL_21` | Mapeo común: estado, adjuntos, respuestas |
| `CL_EDOC_MAP_CO_SUBSQNT_UBL_21` | Mapeo de eventos sobre recibidos |
| `CL_EDOC_MAP_CO`, `CL_EDOC_MAP_CO_SD`, `CL_EDOC_MAP_CO_FI` | Mapeo de la versión anterior (antes de UBL 2.1) |
| `CL_EDOC_INTF_CONN_CO`, `CL_EDOC_INTF_CONN_CO_CI` | Conector (SOAP propio / Integration Suite) |
| `CL_EDOC_CO_UTIL`, `CL_EDOC_CO_CONTINGENCY_RANGE`, `CL_EDOC_CO_MAP_COMPANY_ID`, `CL_EDOC_MAP_CO_CITY_CODE`, `CL_EDOC_CO_SEND_EMAIL`, `CL_EDOC_CO_SEND_CUST_ATTACH`, `CL_EDOC_CO_SEND_ATTACH_VEND`, `CL_EDOC_CO_DISCREPANCY_RESP` | Utilidades: rangos de contingencia, identificación de la empresa, código de municipio, correo y adjuntos, respuesta de discrepancias |
| `CL_EDOC_ACTION_UI_CO_UBL_21`, `CL_EDOC_DIALOG_CO`, `CL_EDOC_DCC_ACTION_WEBUI_CO` | Acciones y diálogos del cockpit |

## Clases de mapeo por mensaje ✅

`EDOMAPCLASSDET` para `COINV` (versión `0001`):

| Interfaz | Fuente SD | Fuente FI | Liquidación |
|---|---|---|---|
| `CO_INVOICE_TRANSM` | `CL_EDOC_MAP_CO_SD_UBL_21` | `CL_EDOC_MAP_CO_FI_UBL_21` | `CL_EDOC_MAP_CO_STLMT_UBL_21` |
| `CO_CREDIT_NOTE_TRANSM` | `CL_EDOC_MAP_CO_SD_UBL_21` | `CL_EDOC_MAP_CO_FI_UBL_21` | `CL_EDOC_MAP_CO_STLMT_UBL_21` |
| `CO_DEBIT_NOTE_TRANSM` | `CL_EDOC_MAP_CO_SD_UBL_21` | `CL_EDOC_MAP_CO_FI_UBL_21` | — |
| `CO_ATTACHED_DOC_TRANSM` / `_RESPONSE` | `CL_EDOC_MAP_CO_UBL_21` | `CL_EDOC_MAP_CO_UBL_21` | — |
| `CO_GET_STATUS_REQUEST` / `_RESPONSE` | `CL_EDOC_MAP_CO_UBL_21` | `CL_EDOC_MAP_CO_UBL_21` | `CL_EDOC_MAP_CO_UBL_21` |
| `CO_INVOICE_RESPONSE`, `CO_CREDIT_NOTE_RESPONSE`, `CO_DEBIT_NOTE_RESPONSE` | `CL_EDOC_MAP_CO_UBL_21` (sin fuente) | | |

La factura desde **facturación convergente** (fuente `CI_DOCUM`, FI-CA) usa `CL_EDOC_CICO_MAPPER` ✅. `COCONT` repite el esquema de `COINV` con los tipos de contingencia. `COSUPPORT` usa `CL_EDOC_MAP_CO_FI_UBL_21` para `CO_INVOICE_TRANSM` y `CO_CREDIT_NOTE_TRANSM` (solo fuente FI). `COINVINC` usa `CL_EDOC_MAP_CO_SUBSQNT_UBL_21` con fuente `SRC_FILE` (interfaces `CO_SUBSQNT_DOC_TRANSM` / `_RESPONSE` y adjuntos).

```sql
SELECT PROCESS, INTERFACE_ID, EDOC_TYPE, SOURCE_TYPE, MAPPING_CLASS FROM EDOMAPCLASSDET WHERE PROCESS = 'COINV'
```

## Estados del proceso COINV ✅

`EDOPROCSTATT` (`PROCESS = 'COINV'`):

| `PROC_STATUS` | Texto | Lectura |
|---|---|---|
| `CREATED` | eDocument creado | Aún no se envió |
| `SEND_REQ` | Envío a DIAN solicitado | En cola |
| `SIGNED` | Firmado pero no enviado | Revisar envío y conectividad |
| `SENT_DIAN` | Enviado a autoridad fiscal | Esperando respuesta |
| `RECE_DIAN` | Recibido por autoridades fiscales | Falta el resultado de la validación |
| `APPR_DIAN` | Aprobado por autoridad fiscal | Validado |
| `REJE_DIAN` | Rechazado por autoridad fiscal | **Rechazo DIAN**: ver reglas en la respuesta |
| `NO_INFO` | No existe información en DIAN | La consulta de estado no encontró el documento |
| `COMM_EXC` | Excepción de comunicación | Conectividad (`references/06`) |
| `SENT_CUST` | Enviado a cliente | |
| `APPR_CUST` / `REJE_CUST` | Autorizado / rechazado por el cliente | Respuesta del adquiriente |
| `FINAL_APPR` / `FINAL_REJE` | Concluido con autorización / rechazo del cliente | Final |
| `CANCELLED` | eDocument cancelado | |
| `SWTCH_CONT` / `SW_CONT_DI` | Cambiado a contingencia / contingencia DIAN | Pasó a `COCONT` |

Para los demás procesos, consulta los estados del propio proceso:

```sql
SELECT PROC_STATUS, DESCRIPTION FROM EDOPROCSTATT WHERE PROCESS = 'COSUPPORT' AND SPRAS = 'S'
```

## Tablas de Colombia ✅

| Tabla | Campos | Contenido |
|---|---|---|
| `EDOCOINV` | `EDOC_GUID`, `EDOC_NUMBER`, `SIGNATURE`, `DATE_TIME_SENT`, `CUFE_ID`, `VARKEY`, `CUST_SENT`, `TRACK_ID` | Datos DIAN de cada factura: número, **CUFE**, firma, fecha y hora de envío, identificador de seguimiento |
| `EDOCOINVINC` | — | Facturas recibidas |
| `EDOC_CO_SUBSQNT` | — | Eventos sobre recibidos |
| `EDOCOPAYROLL` | `EDOC_GUID`, `CUNE`, `PAYROLL_NUMBER`, `EMPLOYEE_CODE`, `EMPLOYEE_FNAME`, `EMPLOYEE_LNAME`, `PAYROLL_DATE`, `XML_TYPE`, `GENERATION_DATE`, `GENERATION_TIME`, `NOTE_TYPE`, `NOVELTY_FLAG` | Nómina electrónica (**CUNE**) |
| `EDOCONUMBER` | `BUKRS`, `EDOC_TYPE`, `VARKEY`, `VALID_FROM`, `VALID_TO`, `NRNR`, `FROMNUMBER`, `TONUMBER` | Asignación de rangos por sociedad y tipo |
| `EDOCORANGES` | `BUKRS`, `NRNR`, `PREFIX`, `TECH_KEY`, `RESOLNR`, `VALID_FROM`, `VALID_TO`, `NAPPRO_RNG` | **Resolución DIAN**: prefijo, clave técnica, número de resolución, vigencia |
| `EDOCONTCTR` | `BUKRS`, `EDOC_TYPE`, `CONT_ACTIVE` | Contingencia activa por sociedad y tipo |
| `EDOCONTSW` | — | Cambio a contingencia |

```sql
-- datos DIAN de una factura
SELECT A~EDOC_GUID, A~PROC_STATUS, B~EDOC_NUMBER, B~CUFE_ID, B~TRACK_ID FROM EDOCUMENT AS A INNER JOIN EDOCOINV AS B ON B~EDOC_GUID = A~EDOC_GUID WHERE A~BUKRS = 'CO01'

-- resoluciones vigentes
SELECT BUKRS, NRNR, PREFIX, RESOLNR, VALID_FROM, VALID_TO FROM EDOCORANGES WHERE BUKRS = 'CO01'
```

## Numeración autorizada (resolución DIAN) ✅

- Transacción **`EDOC_CO_NUMBER`** (rangos de números).
- `EDOCORANGES` guarda por sociedad y rango: **prefijo**, **clave técnica** (`TECH_KEY`, interviene en el CUFE), **número de resolución** y vigencia. `EDOCONUMBER` asigna el rango a cada tipo de eDocument y variante (`VARKEY`).
- Causas típicas de rechazo: resolución vencida (`VALID_TO`), número fuera del rango autorizado, prefijo distinto al autorizado, clave técnica equivocada (CUFE inválido).
- `EDOC_ADAPTOR~GET_VARIABLE_KEY` permite elegir la variante (`VARKEY`) con lógica propia, p. ej. por centro o tipo de documento.

## Contingencia ✅

- Se activa por sociedad y tipo en `EDOCONTCTR` (`CONT_ACTIVE`).
- El documento pasa al proceso `COCONT` (tipos `CO_CONTIN`, `CO_CONTCR`, `CO_CONTDE`); en `COINV` queda `SWTCH_CONT` o `SW_CONT_DI`.
- Rangos de contingencia: `CL_EDOC_CO_CONTINGENCY_RANGE`.
- Al terminar la contingencia, los documentos se transmiten a la DIAN; revisa los pendientes en `COCONT`.

## Documentos recibidos y eventos (RADIAN) ✅

- Proceso `COINVINC`, fuente `SRC_FILE` (el XML recibido), mapeo `CL_EDOC_MAP_CO_SUBSQNT_UBL_21`.
- Transacciones de eventos: `EDOC_CO_INCACK`, `EDOC_CO_INCREC`, `EDOC_CO_INCACC`, `EDOC_CO_INCREJ`, con los tipos `CO_INCACK`, `CO_INCREC`, `CO_INCACC`, `CO_INCREJ`.
- Correspondencia con los eventos DIAN (deducida de los nombres; confírmala en el sistema): `ACK` = acuse de recibo de la factura (030), `REC` = recibo del bien o prestación del servicio (032), `ACC` = aceptación expresa (033), `REJ` = reclamo (031).

## Nómina electrónica ✅

- Proceso `COPAYROLL`, tipo `CO_PAYROLL`, tabla `EDOCOPAYROLL` con el **CUNE**.
- Proxies `CO_EDO_CO21_SEND_PAYROLL`, `CO_EDO_CO21_RECEIVE_PAYROLL`, `CO_EDO_CO21_GET_PAYROLL_STATUS`.
- `NOTE_TYPE` distingue nómina y notas de ajuste (reemplazo o eliminación); `NOVELTY_FLAG` marca novedades.

## Diagnóstico de rechazos de la DIAN

1. **Estado y respuesta**: `REJE_DIAN` en `EDOCUMENT`. La respuesta de la DIAN (reglas incumplidas y su descripción) está en el XML de respuesta (`EDOCUMENTFILE`, se ve en `EDOC_COCKPIT`). Pídele al usuario el código y el texto de la regla si no lo tienes.
2. **Lleva la regla al campo de SAP.** Las reglas de la DIAN tienen un prefijo por grupo del documento (p. ej. `FAD…` datos del documento, `FAJ…` emisor, `FAK…` adquiriente; `NC…`/`ND…`/`DS…` para notas y documento soporte). Ubica el campo del UBL que la regla menciona y su origen:
   - **Emisor o adquiriente** (NIT, DV, tipo de documento, responsabilidades fiscales, dirección y municipio): dato maestro del socio o de la sociedad
   - **Impuestos** (tributo, tarifa, base): indicador de impuesto y su asignación al tributo DIAN
   - **Totales y líneas**: condiciones de precio SD o posiciones FI, redondeos
   - **Numeración, CUFE o fechas**: `EDOCORANGES`, `EDOCONUMBER`
   - **Campo vacío u obligatorio faltante**: mapeo o `EDOC_ADAPTOR`
3. **Corrige en el origen**, no en el XML. Después reenvía desde el cockpit o, si el documento fuente cambió, anula y emite de nuevo según la normativa.

## Normativa (fuera de SAP)

De la normativa DIAN; confirma la versión vigente (anexo técnico de factura electrónica, versión 1.9 en adelante):

- **CUFE** (factura), **CUDE** (notas, documento soporte y eventos), **CUNE** (nómina): códigos únicos calculados con SHA-384 sobre campos del documento y la clave técnica o el PIN del software. SAP los calcula; no los recalcules en una BAdI salvo un requisito nuevo que el estándar aún no cubra (revisa antes las notas de SAP).
- **Códigos de tributo** más usados: `01` IVA, `02` IC, `03` ICA, `04` INC, `05` ReteIVA, `06` ReteRenta, `07` ReteICA, `ZZ` otros.
- **Responsabilidades fiscales** del RUT (ej.: `O-13` gran contribuyente, `O-15` autorretenedor, `O-23` agente de retención IVA, `O-47` régimen simple, `R-99-PN` no aplica). Van en el maestro del tercero.
- **Tipos de documento de identificación**: ver `references/02`. El **DV** del NIT se calcula con módulo 11.
- **AIU** (administración, imprevistos y utilidad) en contratos de construcción, impuestos saludables y otros cargos especiales: revisa si el release los cubre antes de llenarlos por BAdI.
