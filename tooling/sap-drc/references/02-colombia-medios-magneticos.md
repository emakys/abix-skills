# 02 · Colombia: medios magnéticos (exógena) y otros reportes estatutarios

<!-- abix:toc -->
## Contents

- Categorías y reportes de Colombia ✅
- Anatomía real del formato 1001 v10 ✅
- Customizing de los formatos DIAN ✅
- Errores típicos y dónde se corrigen
- Normativa (fuera de SAP)
<!-- /abix:toc -->

Componente SAP para soporte: `FI-LOC-FI-CO-ACR` (reportes estatutarios de Colombia).

## Categorías y reportes de Colombia ✅

Categorías (`SRF_REP_CAT` con `LAND1 = 'CO'`): `CO_DIAN_1001`, `CO_DIAN_1003`, `CO_DIAN_1005`, `CO_DIAN_1006`, `CO_DIAN_1007`, `CO_DIAN_1008`, `CO_DIAN_1009`, `CO_UGPP_AUX_ACCT`, `CO_UGPP_TRIAL_BALANCE`, `CO_VAT_DCL`, `CO_WHT_INCOME_CERT`, `CO_WHT_INCOME_DCL`, `CO_WHT_VAT_CERT`, `CO_WHT_VAT_DCL`, `CO_ACCT_BAL_LEDGER`.

Reportes (`SRF_REPORT_T`; las versiones disponibles cambian con el release, consulta siempre las del sistema):

| Formato / reporte | `REPORT_ID` (versiones vistas) | Contenido |
|---|---|---|
| Base DIAN | `CO_DIAN_BASE_REPORT`, `CO_DIAN_BASE_REPORT_N` | Informe base del que derivan los formatos |
| 1001 | `CO_DIAN_1001_V9`, `CO_DIAN_1001_V10` | Pagos o abonos en cuenta y retenciones practicadas |
| 1003 | `CO_WHT_DIAN_1003_V7` | Retenciones en la fuente que le practicaron |
| 1005 | `CO_VAT_DIAN_1005_V7`, `_V8` | IVA descontable |
| 1006 | `CO_VAT_DIAN_1006_V8` | IVA generado e impuesto al consumo |
| 1007 | `CO_GLA_DIAN_1007_V8`, `_V9`, `_V9_N` | Ingresos recibidos |
| 1008 | `CO_GLA_DIAN_1008_V7` | Saldos de cuentas por cobrar a 31 de diciembre |
| 1009 | `CO_GLA_DIAN_1009_V7` | Saldos de cuentas por pagar (pasivos) a 31 de diciembre |
| UGPP | `CO_UGPP_BASE_REPORT`, `CO_UGPP_AUX_ACCT_V0`, `CO_UGPP_TRIAL_BALANCE_V0` | Auxiliar de cuentas y balance de prueba para la UGPP |
| IVA | `CO_VAT_DCL_V2`, `CO_VAT_RPT` | Declaración de IVA e información detallada |
| Retenciones | `CO_WHT_INC_DCL_V0`, `CO_WHT_INC_CERT_V0`, `CO_WHT_VAT_DCL_V0`, `CO_WHT_VAT_CERT_V0` | Declaraciones y certificados de retención |
| Libros | `CO_BASE_ACCT_BAL_V0`, `CO_MONTHLY_ACCT_BAL_V0` | Saldos de cuentas y libro mayor mensual |

Los sufijos `_N` y las versiones nuevas conviven con las anteriores. Diagnostica siempre la versión que se ejecutó.

```sql
SELECT REPORT_ID, NAME FROM SRF_REPORT_T WHERE REPORT_ID LIKE 'CO%' AND LANGU = 'S'
```

## Anatomía real del formato 1001 v10 ✅

**Documentos** (`SRF_DOCUMENT`): `DIAN_1001_V10` en formato `XML` validado contra el esquema `DIAN_1001V10_XSD`. Sigue existiendo `DIAN_1001_V9`.

**Consultas** (`SRF_QUERY`), las que traen los datos:

| `QUERY_ID` | Origen |
|---|---|
| `FORMAT_1001` | CDS `C_CO_DIANSTRP1001ITMTYPEBPTOT` (totales por concepto y tercero) |
| `ANALYTICS_JRNL_ENTRY_DETAILS` | CDS `C_CO_DIANSTRPFRMT1001VERS10Q` (detalle de asientos, para análisis) |
| `ANALYTICS_BP_MIN_AMT_DETAILS` | CDS `C_CO_DIAN1001TOTBYBPWTHMINAMTQ` (terceros bajo la cuantía mínima) |
| `EMPLOYEE_PAYROLL_DOC_SEL` | CDS `C_CO_DIANSTRPEMPLAGGRGDPYRLLG` (pagos de nómina agregados) |
| `GET_FORMATTED_TIMESTAMP` | Clase `CL_FICODIAN_TIMESTAMP_FRMTR`, método `GET_FORMATTED_TIMESTAMP` |
| `BUILD_FILENAME`, `TAX_NUMBER`, `GET_CITY_CODE`, `GET_BP_NAMES`, `GET_AMT_*` | Funciones de la definición (nombre de archivo, NIT, municipio, nombres, importes de retención) |

**Mapeo** (`SRF_MAPPING`), ejemplos del registro de cada tercero (elemento `0000000013`): concepto (`CO_DIANREPORTITEMTYPE`), tipo de documento (`CO_DIANTAXNUMBERTYPE`), NIT (consulta `TAX_NUMBER`), apellidos y nombres (`LASTNAME`, `ADDITIONALLASTNAME`, `FIRSTNAME`, `MIDDLENAME`), razón social (`BUSINESSPARTNERORGLONGNAME`), dirección, departamento y municipio (`STREETNAME`, `REGION`, `CO_DIANCITYCODE`), país (`CO_DIANCOUNTRY`), importes deducibles y no deducibles (`DCBLGLACCTPAYTSAMTINRPTGCRCY`, `NONDCBLGLACCTPAYTAMTINRPTGCRCY`…) y retenciones (`WHLDGTXINCAMTINRPTGCURRENCY`, `TAKENWHLDGTAXINCAMTINRPTGCRCY`). La cabecera lleva literales: formato `1001` y versión `10`.

**Para encontrar de dónde sale un campo:** elemento → `SRF_MAPPING` (`QUERY_ID_S`, `COLUMN_NAME_S`) → `SRF_QUERY` (CDS) → `ReadDdl` de la CDS → tabla y campo de origen (asientos de ACDOCA, socio comercial, retenciones).

## Customizing de los formatos DIAN ✅

| Tabla | Texto | Campos / uso |
|---|---|---|
| `DIAN_C_FORMATS` | Configuración de formatos DIAN | `DIAN_YEAR`, `DIAN_FORMAT`, `VERSION`, `EXCHANGE_RATE_TYPE`, `DIAN_ID_TYPE`, `MIN_AMOUNT` (cuantía mínima), `NIT_MIN_ACCOUNT` (NIT para cuantías menores), `NAME_MIN_AMOUNT`, `WAERS` |
| `DIAN_SY_FORMATS` | Definición de formatos DIAN | Formatos y versiones conocidos por el sistema |
| `DIAN_SY_NITS` | Definición de rango de NIT DIAN | NIT especiales (cuantías menores, exterior) |
| `PCO_MAG_MED`, `T7CO31`, `T7CO36`, `T7CO37` | Medios magnéticos de nómina (HCM Colombia) | Información de medios magnéticos, agrupación de conceptos DIAN, tipos de entidad, equivalencias de tipos de documento |
| `T77PAYCO_DIANC` | Equivalencia de países DIAN (nómina) | Código de país DIAN |

```sql
SELECT DIAN_YEAR, DIAN_FORMAT, VERSION, MIN_AMOUNT, NIT_MIN_ACCOUNT, WAERS FROM DIAN_C_FORMATS
```

Antes de ejecutar un formato revisa que exista la fila del año y formato en `DIAN_C_FORMATS` con la versión que pide la DIAN ese año.

## Errores típicos y dónde se corrigen

| Síntoma | Causa probable | Dónde se corrige |
|---|---|---|
| `GEF` con `7Q 702` (no se seleccionó ningún registro) | Período o sociedad sin movimientos, entidad de reporting mal asignada, falta la fila en `DIAN_C_FORMATS` | Parámetros de la ejecución o customizing |
| `GWE` con `ID_WT 178` (sin NIF del socio) | Tercero sin número fiscal | Dato maestro del socio comercial (BP, números de identificación fiscal) |
| Tercero agrupado en cuantías menores sin deberlo | `MIN_AMOUNT` / `NIT_MIN_ACCOUNT` del año | `DIAN_C_FORMATS` |
| Concepto DIAN equivocado o vacío | Cuenta o indicador de retención sin el concepto del formato | Configuración de conceptos del país (en la app de DRC) |
| Municipio o departamento vacío | Dirección del tercero incompleta | Dato maestro del socio |
| El archivo no valida contra la DIAN | Versión del formato distinta a la exigida ese año | Ejecutar la versión vigente (`_V10`…) y revisar `DIAN_C_FORMATS.VERSION` |

## Normativa (fuera de SAP)

Lo que sigue sale de la normativa DIAN, no del sistema: confírmalo con la resolución vigente del año gravable.

- La **resolución de exógena** de cada año fija formatos, versiones, conceptos y cuantías.
- **Cuantías menores**: los terceros por debajo del tope se informan agregados con un NIT genérico (habitualmente `222222222`). En SAP lo controlan `MIN_AMOUNT` y `NIT_MIN_ACCOUNT`.
- **Tipos de documento DIAN** (los más comunes): 11 registro civil, 12 tarjeta de identidad, 13 cédula de ciudadanía, 21 tarjeta de extranjería, 22 cédula de extranjería, 31 NIT, 41 pasaporte, 42 documento de identificación extranjero, 43 sin identificación del exterior.
- **NIT y dígito de verificación**: el DV se calcula con módulo 11 sobre el NIT; un DV equivocado en el maestro rechaza el archivo.
