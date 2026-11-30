# Consultas CO verificadas

Para la tool `GetSqlQuery` del servidor MCP `sap-adt` (solo lectura). Cada consulta se ejecutó en un
S/4HANA 2023. Reemplazar solo los `{marcadores}`; centros de coste, órdenes y cuentas van con ceros a
la izquierda. El SQL libre de ADT usa sintaxis ABAP SQL: con alias de tabla se escribe `A~CAMPO`
(`A.CAMPO` corta la sentencia) y no acepta líneas de más de 255 caracteres. `{idioma}` = clave de idioma de una letra (`S` español, `E` inglés, `P` portugués…): la del usuario.

Cada consulta va en UNA sola línea de 200 caracteres como máximo, contando los valores ya reemplazados: en ECC (SAP_BASIS 7.50) el SQL libre
de ADT une las líneas sin espacio (`FROM DD02L` + `WHERE` → `DD02LWHERE`) y una línea más larga falla;
en S/4HANA el mismo formato funciona.

## Contenido
- Área de controlling
- Centros de coste y de beneficio
- Órdenes internas y liquidación
- Costes reales
- Clases de actividad, clases de coste y grupos

## Área de controlling

Componentes activos del área (vale la fila con el mayor `GJAHR` menor o igual al ejercicio): `KOSTS`
centros de coste, `AUFTR` órdenes, `PRJKT` proyectos, `ERGBR` CO-PA (vacío = inactivo).

```sql
SELECT GJAHR, KOSTS, AUFTR, PRJKT, ERGBR FROM TKA00 WHERE KOKRS = '{area}' ORDER BY GJAHR DESCENDING
```

```sql
SELECT A~BUKRS, A~KOKRS, B~BEZEI, B~WAERS, B~KTOPL FROM TKA02 AS A INNER JOIN TKA01 AS B ON B~KOKRS = A~KOKRS WHERE A~BUKRS = '{sociedad}'
```

## Centros de coste y de beneficio

```sql
SELECT KOSTL, DATBI, KOSAR, BUKRS, PRCTR FROM CSKS WHERE KOKRS = '{area}' AND KOSTL = '{centro_coste}'
```

```sql
SELECT DATBI, KTEXT FROM CSKT WHERE KOKRS = '{area}' AND KOSTL = '{centro_coste}' AND SPRAS = '{idioma}'
```

```sql
SELECT PRCTR, DATAB, DATBI, SEGMENT, VERAK FROM CEPC WHERE KOKRS = '{area}' AND PRCTR = '{centro_beneficio}'
```

```sql
SELECT DATBI, KTEXT FROM CEPCT WHERE KOKRS = '{area}' AND PRCTR = '{centro_beneficio}' AND SPRAS = '{idioma}'
```

Sociedades asignadas a un centro de beneficio:

```sql
SELECT KOKRS, PRCTR, BUKRS FROM CEPC_BUKRS WHERE KOKRS = '{area}' AND PRCTR = '{centro_beneficio}'
```

## Órdenes internas y liquidación

```sql
SELECT A~AUFNR, A~AUART, A~AUTYP, A~KTEXT, A~BUKRS, A~KOSTV, A~PRCTR, A~OBJNR, B~TXT FROM AUFK AS A INNER JOIN T003P AS B ON B~AUART = A~AUART WHERE A~AUFNR = '{orden}' AND B~SPRAS = '{idioma}'
```

Regla de liquidación de la orden (con el `OBJNR` de la consulta anterior):

```sql
SELECT LFDNR, KONTY, PERBZ, PROZS, KOSTL, AUFNR, PS_PSP_PNR, HKONT, PRCTR, VERSN FROM COBRB WHERE OBJNR = '{objnr}'
```

`KONTY` = tipo de receptor (`KS` centro de coste, `OR` orden, `PR` PEP, `SK` cuenta de mayor, `AN`
activo…); `PERBZ` = tipo de liquidación (`PER` periódica, `GES` total).

## Costes reales

Por cuenta (clase de coste) de un centro de coste en un ejercicio:

```sql
SELECT RACCT, SUM( HSL ) AS IMPORTE FROM ACDOCA WHERE RLDNR = '0L' AND KOKRS = '{area}' AND RCNTR = '{centro_coste}' AND GJAHR = '{ejercicio}' GROUP BY RACCT ORDER BY RACCT
```

Por operación CO de una orden (para ver si ya se liquidó: `KOAO`):

```sql
SELECT VRGNG, POPER, SUM( HSL ) AS IMPORTE FROM ACDOCA WHERE RLDNR = '0L' AND AUFNR = '{orden}' AND GJAHR = '{ejercicio}' GROUP BY VRGNG, POPER ORDER BY POPER
```

Texto de las operaciones CO:

```sql
SELECT VRGNG, TXT FROM TJ01T WHERE SPRAS = '{idioma}'
```

En ECC (sin ACDOCA), costes reales de un objeto CO por clase de coste (`WRTTP = '04'` real):

```sql
SELECT KSTAR, SUM( WKGBTR ) AS IMPORTE FROM COEP WHERE KOKRS = '{area}' AND OBJNR = '{objnr}' AND GJAHR = '{ejercicio}' AND WRTTP = '04' GROUP BY KSTAR
```

## Clases de actividad, clases de coste y grupos

```sql
SELECT A~LSTAR, A~DATAB, A~DATBI, B~KTEXT FROM CSLA AS A INNER JOIN CSLT AS B ON B~KOKRS = A~KOKRS AND B~LSTAR = A~LSTAR AND B~DATBI = A~DATBI WHERE A~KOKRS = '{area}' AND B~SPRAS = '{idioma}'
```

Categoría CO de una clase de coste:

```sql
SELECT KSTAR, DATAB, DATBI, KATYP FROM CSKB WHERE KOKRS = '{area}' AND KSTAR = '{cuenta}'
```

Grupos de centros de coste (`SETCLASS` `0101`; centros de beneficio `0106`):

```sql
SELECT SETNAME, DESCRIPT FROM SETHEADERT WHERE SETCLASS = '0101' AND SUBCLASS = '{area}' AND LANGU = '{idioma}'
```

Versiones de plan:

```sql
SELECT VERSN, TXT FROM TKT09 WHERE KOKRS = '{area}' AND LANGU = '{idioma}'
```
