# Consultas PS verificadas

Para la tool `GetSqlQuery` del servidor MCP `sap-adt` (solo lectura). Cada consulta se ejecutó en un
S/4HANA 2023. Reemplazar solo los `{marcadores}`. El SQL libre de ADT usa sintaxis ABAP SQL: con alias
de tabla se escribe `A~CAMPO` (`A.CAMPO` corta la sentencia) y no acepta líneas de más de 255
caracteres. `{idioma}` = clave de idioma de una letra (`S` español, `E` inglés…): la del usuario.

Cada consulta va en UNA sola línea de 200 caracteres como máximo, contando los valores ya reemplazados: en ECC (SAP_BASIS 7.50) el SQL libre
de ADT une las líneas sin espacio (`FROM DD02L` + `WHERE` → `DD02LWHERE`) y una línea más larga falla;
en S/4HANA el mismo formato funciona.

## Contenido
- PEP y proyecto a partir del código del usuario
- Estructura del proyecto
- Estado
- Costes reales y liquidación
- Presupuesto

## PEP y proyecto a partir del código del usuario

```sql
SELECT A~PSPNR, A~POSID, A~POST1, A~STUFE, A~BELKZ, A~PBUKR, A~OBJNR, B~PSPID FROM PRPS AS A INNER JOIN PROJ AS B ON B~PSPNR = A~PSPHI WHERE A~POSID = '{pep}'
```

## Estructura del proyecto

```sql
SELECT A~POSID, A~POST1, A~STUFE, A~BELKZ, A~PSPNR FROM PRPS AS A INNER JOIN PROJ AS B ON B~PSPNR = A~PSPHI WHERE B~PSPID = '{proyecto}' ORDER BY A~POSID
```

## Estado

Con el `OBJNR` del PEP (`PR` + número interno):

```sql
SELECT A~STAT, B~TXT04, B~TXT30 FROM JEST AS A INNER JOIN TJ02T AS B ON B~ISTAT = A~STAT WHERE A~OBJNR = '{objnr}' AND A~INACT = ' ' AND B~SPRAS = '{idioma}'
```

## Costes reales y liquidación

Con el número interno del PEP (`PSPNR`):

```sql
SELECT GJAHR, POPER, RACCT, SUM( HSL ) AS IMPORTE FROM ACDOCA WHERE RLDNR = '0L' AND PS_PSP_PNR = '{pep_interno}' GROUP BY GJAHR, POPER, RACCT ORDER BY GJAHR, POPER
```

```sql
SELECT LFDNR, KONTY, PERBZ, PROZS, KOSTL, AUFNR, PS_PSP_PNR, HKONT FROM COBRB WHERE OBJNR = '{objnr}'
```

En ECC (sin ACDOCA), costes reales del PEP por su `OBJNR` (`WRTTP = '04'` real):

```sql
SELECT KSTAR, SUM( WKGBTR ) AS IMPORTE FROM COEP WHERE OBJNR = '{objnr}' AND GJAHR = '{ejercicio}' AND WRTTP = '04' GROUP BY KSTAR
```

## Presupuesto

```sql
SELECT WRTTP, VORGA, VERSN, TWAER, WTGES FROM BPGE WHERE OBJNR = '{objnr}'
```
