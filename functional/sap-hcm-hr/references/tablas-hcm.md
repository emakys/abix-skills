# Tablas HCM

Verificado contra el diccionario de un S/4HANA 2023 (DD02L/DD03L); las tablas de HCM on-premise son
las mismas en ECC. Ante la duda: `SELECT FIELDNAME FROM DD03L WHERE TABNAME = '…' AND AS4LOCAL = 'A'`.

## Contenido
- Infotipos de personal
- Gestión organizacional
- Tiempos y nómina
- Customizing

## Infotipos de personal

Cada infotipo es una tabla `PAnnnn` con clave `PERNR`, `SUBTY`, `OBJPS`, `SPRPS`, `ENDDA`, `BEGDA`,
`SEQNR`.

| Tabla | Infotipo | Campos útiles |
|---|---|---|
| PA0000 | Medidas | MASSN (clase de medida), MASSG (motivo), STAT2 (estado de ocupación) |
| PA0001 | Asignación organizativa | BUKRS, WERKS (división de personal), BTRTL, PERSG, PERSK, ABKRS (área de nómina), KOSTL, ORGEH, PLANS, STELL, ENAME |
| PA0002 | Datos personales | NACHN, VORNA, GBDAT, SPRSL |
| PA2001 / PA2002 / PA2006 | Absentismos / presencias / contingentes | por clase (`SUBTY` = `AWART`) |

## Gestión organizacional

| Tabla | Clave | Campos útiles |
|---|---|---|
| HRP1000 (objeto) | PLVAR, OTYPE, OBJID, ISTAT, BEGDA, ENDDA, LANGU | SHORT, STEXT |
| HRP1001 (relación) | PLVAR, OTYPE, OBJID, RSIGN, RELAT, BEGDA, ENDDA, SCLAS, SOBID | |

La variante de plan activa suele ser `PLVAR = '01'`.

## Tiempos y nómina

- Resultados de evaluación de tiempos y de nómina: clusters en `PCL1`/`PCL2` (no legibles por SQL).
- Índice de nóminas: `HRPY_RGDIR` (`PERNR`, `SEQNR`, `ABKRS`, `FPPER` período para, `INPER` período en,
  `FPBEG`/`FPEND`, `PAYDT`, `SRTZA` estado: A actual, P anterior, O antiguo; `VOID`).

## Customizing

| Tabla | Contenido | Idioma |
|---|---|---|
| T500P | Divisiones de personal (`PERSA`, `NAME1`, `BUKRS`, `MOLGA`) | — |
| T001P | Subdivisiones (`WERKS`, `BTRTL`, `MOLGA`) | — |
| T503T | Áreas de personal (`PERSK`, `PTEXT`) | SPRSL |
| T529T | Clases de medida (`MASSN`, `MNTXT`) | SPRSL |
| T529U | Estados (`STATN`, `STATV`, `TEXT1`) | SPRSL |
| T512T | Conceptos de nómina (`MOLGA`, `LGART`, `LGTXT`, `KZTXT`) | SPRSL |
| T554T | Clases de absentismo/presencia (`AWART`, `ATEXT`) | SPRSL |
