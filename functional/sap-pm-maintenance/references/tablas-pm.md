# Tablas PM

Verificado contra el diccionario de un S/4HANA 2023 (DD02L/DD03L); las tablas de PM son las mismas en
ECC. Ante la duda: `SELECT FIELDNAME FROM DD03L WHERE TABNAME = '…' AND AS4LOCAL = 'A'`.

## Contenido
- Objetos técnicos
- Avisos y órdenes
- Planes de mantenimiento
- Puntos de medida
- Cómo se unen

## Objetos técnicos

| Tabla | Clave | Campos útiles |
|---|---|---|
| EQUI (equipo) | EQUNR | EQTYP, EQART, HERST, TYPBZ, SERGE, MATNR, OBJNR |
| EQUZ (segmentos de tiempo) | EQUNR, DATBI | IWERK, INGRP, GEWRK, HEQUI (equipo superior), ILOAN |
| EQKT (texto) | EQUNR, SPRAS | EQKTX |
| IFLOT (ubicación técnica) | TPLNR | FLTYP, TPLMA (superior), IWERK, INGRP, EQART, OBJNR, ILOAN |
| IFLOTX (texto) | TPLNR, SPRAS | PLTXT |
| ILOA (ubicación e imputación) | ILOAN | SWERK, STORT, BUKRS, KOSTL, ANLNR, TPLNR, AUFNR |

## Avisos y órdenes

| Tabla | Clave | Campos útiles |
|---|---|---|
| QMEL (aviso, compartida con QM) | QMNUM | QMART, QMTXT, ERDAT, AUFNR, OBJNR |
| QMIH (datos PM del aviso) | QMNUM | EQUNR, ILOAN, IWERK, INGRP, ILART, MSAUS (parada), AUSVN/AUSBS (inicio/fin de avería), WARPL |
| AUFK / AFKO | AUFNR | cabecera común de órdenes |
| AFIH (datos PM de la orden) | AUFNR | EQUNR, ILOAN, IWERK, QMNUM, ILART, PRIOK, WARPL, ABNUM, WAPOS, GEWRK |

## Planes de mantenimiento

| Tabla | Clave | Campos útiles |
|---|---|---|
| MPLA (plan) | WARPL | WPTXT, STRAT (estrategia), OBJNR |
| MPOS (posición) | WAPOS | WARPL, EQUNR, IWERK, ILART, PSTXT |
| MHIS (llamadas) | WARPL, ABNUM | NPLDA (fecha planificada), LRMDT (última confirmación), TERMA (tipo de llamada) |

## Puntos de medida

`IMPTT` (punto: `POINT`, `MPOBJ` objeto, `PSORT`, `MRNGU` unidad) e `IMRG` (documento de medición:
`MDOCM`, `POINT`, `IDATE`, `READG` lectura, `RECDV` valor registrado, `CNTRR` contador).

## Cómo se unen

- Equipo vigente: `EQUZ` con `DATBI = '99991231'`; imputación por `EQUZ-ILOAN` = `ILOA-ILOAN`.
- Aviso: `QMEL-QMNUM` = `QMIH-QMNUM`; orden del aviso en `QMEL-AUFNR`.
- Orden: `AUFK-AUFNR` = `AFIH-AUFNR` = `AFKO-AUFNR`; estado por `AUFK-OBJNR`.
- Plan: `MPLA-WARPL` = `MPOS-WARPL` = `MHIS-WARPL`; órdenes generadas con `AFIH-WARPL`/`ABNUM`.
