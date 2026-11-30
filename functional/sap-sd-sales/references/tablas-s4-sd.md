# Tablas SD en S/4HANA

Solo para S/4HANA (en ECC el estado está en VBUK/VBUP, las condiciones en KONV y el crédito en KNKK).
Verificado contra el diccionario de un S/4HANA 2023 (DD02L/DD03L); en S/4, `VBUK`, `VBUP`, `KONV` y
`KNKK` existen pero están vacías. Ante la duda: `SELECT FIELDNAME FROM DD03L WHERE TABNAME = '…' AND AS4LOCAL = 'A'`.

## Contenido
- Documentos y sus campos de estado
- Flujo de documentos
- Precios
- Crédito

## Documentos y sus campos de estado

| Tabla | Clave | Campos útiles |
|---|---|---|
| VBAK (cabecera pedido) | VBELN | AUART, VKORG, VTWEG, SPART, KUNNR, ERDAT, NETWR, WAERK, KNUMV, LIFSK, FAKSK, GBSTK, LFSTK, ABSTK, CMGST, FKSAK |
| VBAP (posición pedido) | VBELN, POSNR | MATNR, WERKS, KWMENG, PSTYV, ABGRU, NETWR, GBSTA, LFSTA, ABSTA, FKSAA |
| VBEP (repartos) | VBELN, POSNR, ETENR | fechas y cantidades confirmadas |
| LIKP / LIPS (entrega) | VBELN / VBELN, POSNR | LIKP: GBSTK, WBSTK (salida de mercancías), FKSTK (facturación) |
| VBRK / VBRP (factura) | VBELN / VBELN, POSNR | VBRK: FKART, FKDAT, KUNAG, NETWR, RFBSK, FKSTO (anulada), SFAKN (factura anulada) |
| VBPA (interlocutores) | VBELN, POSNR, PARVW | KUNNR, PERNR, ADRNR |
| TVAK / TVAKT | AUART | clase de pedido y su texto |

Valores de estado (`GBSTK`, `LFSTK`…): vacío no relevante, `A` no tratado, `B` tratado parcialmente,
`C` tratado completamente.

## Flujo de documentos

`VBFA`: documento anterior `VBELV`/`POSNV` (tipo `VBTYP_V`) → siguiente `VBELN`/`POSNN` (tipo
`VBTYP_N`), cantidad `RFMNG`. Tipos en `references/codigos-y-errores.md`.

## Precios

`PRCD_ELEMENTS` por `KNUMV` (del pedido o la factura): `KPOSN` posición, `STUNR` paso del esquema,
`KSCHL` clase de condición, `KBETR` importe o porcentaje, `KWERT` valor, `WAERS`, `KINAK` (condición
inactiva, con el motivo).

## Crédito

`UKMBP_CMS_SGM` por business partner (`PARTNER`) y segmento de crédito (`CREDIT_SGMNT`):
`CREDIT_LIMIT`, `XBLOCKED`, `LIMIT_VALID_DATE`. El estado de crédito del pedido está en `VBAK-CMGST`.
