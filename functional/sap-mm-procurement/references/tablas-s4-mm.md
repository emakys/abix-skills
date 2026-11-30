# Tablas MM en S/4HANA

Solo para S/4HANA (en ECC los documentos de material están en MKPF/MSEG y el stock en MARD/MCHB como
tablas reales). Verificado contra el diccionario de un S/4HANA 2023 (DD02L/DD03L). Ante la duda en
otro release: `SELECT FIELDNAME FROM DD03L WHERE TABNAME = '…' AND AS4LOCAL = 'A'`.

## Contenido
- Tabla u objeto de reemplazo
- MATDOC
- Compras: solicitud, pedido, historial
- Facturas
- Stock y valoración

## Tabla u objeto de reemplazo

| Objeto | En S/4HANA | Para qué usarlo |
|---|---|---|
| MATDOC | Tabla | Documentos de material (cabecera y posiciones juntas) |
| MKPF, MSEG | Objeto de reemplazo `NSDM_V_MKPF`, `NSDM_V_MSEG` | Compatibilidad; preferir MATDOC |
| MARD, MCHB, MARC | Objeto de reemplazo `NSDM_V_MARD`, `NSDM_V_MCHB`, `NSDM_V_MARC` | Stock calculado desde MATDOC |
| MBEW | Objeto de reemplazo `MBVMBEW` | Valoración |
| EKKO, EKPO, EKET, EKBE, EKKN, EBAN, EINA, EINE, RBKP, RSEG, T156, T156T, T16FS | Tabla | directo |

## MATDOC

Clave `MBLNR`, `MJAHR`, `ZEILE`. Campos útiles: `BWART` (clase de movimiento), `MATNR`, `WERKS`,
`LGORT`, `CHARG`, `MENGE`, `MEINS`, `DMBTR`, `SHKZG`, `SOBKZ` (stock especial), `EBELN`/`EBELP`,
`LIFNR`, `KUNNR`, `BUDAT`, `CANCELLED`, `SMBLN` (documento que anula), `XAUTO` (posición generada
automáticamente), `RECORD_TYPE` (`MDOC` = documento de material).

## Compras: solicitud, pedido, historial

| Tabla | Campos clave |
|---|---|
| EBAN (solicitud) | BANFN, BNFPO, BSART, MATNR, WERKS, MENGE, FRGKZ, FRGZU, STATU, EBELN, EBELP, LOEKZ |
| EKKO (cabecera pedido) | EBELN, BSART, BUKRS, EKORG, EKGRP, LIFNR, BEDAT, FRGGR, FRGSX, FRGKE, FRGZU, LOEKZ |
| EKPO (posición pedido) | EBELN, EBELP, MATNR, WERKS, LGORT, MENGE, MEINS, NETPR, PEINH, PSTYP, KNTTP, ELIKZ, EREKZ, WEPOS, REPOS, LOEKZ |
| EKBE (historial) | EBELN, EBELP, VGABE, GJAHR, BELNR, BUZEI, BWART, BUDAT, MENGE, DMBTR, WRBTR, SHKZG |

Liberación del pedido: grupo `FRGGR`, estrategia `FRGSX`, indicador `FRGKE`, estado `FRGZU`
(códigos ya liberados). La estrategia se define en `T16FS`.

## Facturas

| Tabla | Campos clave |
|---|---|
| RBKP (cabecera) | BELNR, GJAHR, BUKRS, LIFNR, BUDAT, XBLNR, RMWWR, WAERS, RBSTAT, ZLSPR |
| RSEG (posición) | BELNR, GJAHR, BUZEI, EBELN, EBELP, MATNR, MENGE, WRBTR, SHKZG |

## Stock y valoración

| Objeto | Campos |
|---|---|
| MARD | MATNR, WERKS, LGORT, LABST (libre), INSME (calidad), SPEME (bloqueado) |
| MCHB | MATNR, WERKS, LGORT, CHARG, CLABS |
| MBEW | MATNR, BWKEY, BWTAR, LBKUM (stock valorado), SALK3 (valor), VPRSV (S estándar / V medio), STPRS, VERPR, PEINH |
| MARV | BUKRS, LFGJA/LFMON (período actual MM), VMGJA/VMMON (anterior) |
