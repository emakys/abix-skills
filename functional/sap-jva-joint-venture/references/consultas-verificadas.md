# Consultas JVA verificadas

Para la tool `GetSqlQuery` del servidor MCP `sap-adt` (solo lectura). Cada consulta se ejecutó en un
S/4HANA 2023. Reemplazar solo los `{marcadores}`. El SQL libre de ADT usa sintaxis ABAP SQL: con alias
de tabla se escribe `A~CAMPO` (`A.CAMPO` corta la sentencia) y no acepta líneas de más de 255
caracteres. `{idioma}` = clave de idioma de una letra (`S` español, `E` inglés…).

Cada consulta va en UNA sola línea de 200 caracteres como máximo, contando los valores ya reemplazados: en ECC (SAP_BASIS 7.50) el SQL libre
de ADT une las líneas sin espacio (`FROM DD02L` + `WHERE` → `DD02LWHERE`) y agrega su propio `INTO … UP TO`
en la misma línea, así que más de ~209 caracteres falla;
en S/4HANA el mismo formato funciona.

## Contenido
- Ventures de la sociedad
- Grupos de participación y porcentajes
- Datos JV de un objeto de coste
- Contabilizaciones JV
- Indicadores de recuperación

## Ventures de la sociedad

```sql
SELECT A~VNAME, B~VTEXT, A~VTYPE, A~VCLASS, A~OPERATOR FROM T8JV AS A LEFT OUTER JOIN T8JVT AS B ON B~BUKRS = A~BUKRS AND B~VNAME = A~VNAME AND B~SPRAS = '{idioma}' WHERE A~BUKRS = '{sociedad}'
```

## Grupos de participación y porcentajes

```sql
SELECT ETYPE, FDATE, EGRUP FROM T8JG WHERE BUKRS = '{sociedad}' AND VNAME = '{venture}' ORDER BY FDATE DESCENDING
```

```sql
SELECT PARTN, EQSHARE, STOPPAY FROM T8J9C WHERE BUKRS = '{sociedad}' AND JOA = '{joa}' AND EGRUP = '{grupo}'
```

## Datos JV de un objeto de coste

```sql
SELECT KOSTL, VNAME, RECID, ETYPE FROM CSKS WHERE KOKRS = '{area}' AND KOSTL = '{centro_coste}'
```

```sql
SELECT POSID, VNAME, RECID, ETYPE FROM PRPS WHERE POSID = '{pep}'
```

## Contabilizaciones JV

```sql
SELECT VNAME, EGRUP, RECID, VPTNR, SUM( HSL ) AS IMPORTE FROM ACDOCA WHERE RLDNR = '0L' AND RBUKRS = '{sociedad}' AND GJAHR = '{ejercicio}' AND VNAME = '{venture}' GROUP BY VNAME, EGRUP, RECID, VPTNR
```

## Indicadores de recuperación

```sql
SELECT A~RECID, B~TTEXT, A~XRECR, A~BILLB FROM T8JJ AS A LEFT OUTER JOIN T8JJT AS B ON B~BUKRS = A~BUKRS AND B~RECID = A~RECID AND B~SPRAS = '{idioma}' WHERE A~BUKRS = '{sociedad}'
```
