# Consultas PM verificadas

Para la tool `GetSqlQuery` del servidor MCP `sap-adt` (solo lectura). Cada consulta se ejecutó en un
S/4HANA 2023. Reemplazar solo los `{marcadores}`; equipos (18 posiciones), avisos y órdenes (12) van
con ceros a la izquierda. El SQL libre de ADT usa sintaxis ABAP SQL: con alias de tabla se escribe
`A~CAMPO` (`A.CAMPO` corta la sentencia) y no acepta líneas de más de 255 caracteres. `{idioma}` =
clave de idioma de una letra (`S` español, `E` inglés…): la del usuario.

Cada consulta va en UNA sola línea de 200 caracteres como máximo, contando los valores ya reemplazados: en ECC (SAP_BASIS 7.50) el SQL libre
de ADT une las líneas sin espacio (`FROM DD02L` + `WHERE` → `DD02LWHERE`) y una línea más larga falla;
en S/4HANA el mismo formato funciona.

## Contenido
- Equipo y ubicación técnica
- Aviso
- Orden de mantenimiento
- Plan de mantenimiento
- Mediciones

## Equipo y ubicación técnica

```sql
SELECT A~EQUNR, A~EQTYP, A~EQART, B~IWERK, B~INGRP, B~ILOAN FROM EQUI AS A INNER JOIN EQUZ AS B ON B~EQUNR = A~EQUNR WHERE A~EQUNR = '{equipo}' AND B~DATBI = '99991231'
```

Ubicación e imputación (con el `ILOAN` anterior):

```sql
SELECT TPLNR, SWERK, KOSTL, ANLNR, BUKRS FROM ILOA WHERE ILOAN = '{iloan}'
```

```sql
SELECT A~TPLNR, A~FLTYP, A~TPLMA, A~IWERK, B~PLTXT FROM IFLOT AS A INNER JOIN IFLOTX AS B ON B~TPLNR = A~TPLNR WHERE A~TPLNR = '{ubicacion_tecnica}' AND B~SPRAS = '{idioma}'
```

## Aviso

```sql
SELECT A~QMNUM, A~QMART, A~QMTXT, A~ERDAT, A~AUFNR, B~EQUNR, B~ILART, B~MSAUS, B~AUSVN, B~AUSBS FROM QMEL AS A INNER JOIN QMIH AS B ON B~QMNUM = A~QMNUM WHERE A~QMNUM = '{aviso}'
```

## Orden de mantenimiento

```sql
SELECT A~AUFNR, A~AUART, A~AUTYP, A~OBJNR, B~EQUNR, B~QMNUM, B~ILART, B~PRIOK, B~WARPL, B~ABNUM, B~GEWRK FROM AUFK AS A INNER JOIN AFIH AS B ON B~AUFNR = A~AUFNR WHERE A~AUFNR = '{orden}'
```

Estados vigentes (con el `OBJNR` de la orden o del aviso):

```sql
SELECT A~STAT, B~TXT04, B~TXT30 FROM JEST AS A INNER JOIN TJ02T AS B ON B~ISTAT = A~STAT WHERE A~OBJNR = '{objnr}' AND A~INACT = ' ' AND B~SPRAS = '{idioma}'
```

## Plan de mantenimiento

```sql
SELECT A~WARPL, A~WPTXT, A~STRAT, B~ABNUM, B~NPLDA, B~LRMDT, B~TERMA FROM MPLA AS A INNER JOIN MHIS AS B ON B~WARPL = A~WARPL WHERE A~WARPL = '{plan}' ORDER BY B~ABNUM
```

## Mediciones

```sql
SELECT A~POINT, A~PSORT, A~MRNGU, B~MDOCM, B~IDATE, B~READG, B~RECDV, B~CNTRR FROM IMPTT AS A INNER JOIN IMRG AS B ON B~POINT = A~POINT WHERE A~MPOBJ = '{objnr}'
```
