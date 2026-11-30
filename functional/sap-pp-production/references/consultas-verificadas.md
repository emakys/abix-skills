# Consultas PP verificadas

Para la tool `GetSqlQuery` del servidor MCP `sap-adt` (solo lectura). Cada consulta se ejecutó en un
S/4HANA 2023. Reemplazar solo los `{marcadores}`; órdenes y materiales numéricos van con ceros a la
izquierda (orden: 12 posiciones). El SQL libre de ADT usa sintaxis ABAP SQL: con alias de tabla se
escribe `A~CAMPO` (`A.CAMPO` corta la sentencia) y no acepta líneas de más de 255 caracteres.
`{idioma}` = clave de idioma de una letra (`S` español, `E` inglés…): la del usuario.

Cada consulta va en UNA sola línea de 200 caracteres como máximo, contando los valores ya reemplazados: en ECC (SAP_BASIS 7.50) el SQL libre
de ADT une las líneas sin espacio (`FROM DD02L` + `WHERE` → `DD02LWHERE`) y una línea más larga falla;
en S/4HANA el mismo formato funciona.

## Contenido
- Orden y su estado
- Operaciones y componentes
- Notificaciones
- Lista de materiales y hoja de ruta
- Órdenes previsionales

## Orden y su estado

```sql
SELECT A~AUFNR, B~AUART, B~AUTYP, B~WERKS, A~PLNBEZ, A~GAMNG, A~GSTRP, A~GLTRP, A~AUFPL, A~RSNUM, B~OBJNR FROM AFKO AS A INNER JOIN AUFK AS B ON B~AUFNR = A~AUFNR WHERE A~AUFNR = '{orden}'
```

Estados vigentes con su texto (con el `OBJNR` de la consulta anterior):

```sql
SELECT A~STAT, B~TXT04, B~TXT30 FROM JEST AS A INNER JOIN TJ02T AS B ON B~ISTAT = A~STAT WHERE A~OBJNR = '{objnr}' AND A~INACT = ' ' AND B~SPRAS = '{idioma}'
```

## Operaciones y componentes

```sql
SELECT A~VORNR, A~ARBID, A~STEUS, A~LTXA1, B~MGVRG, B~LMNGA, B~XMNGA FROM AFVC AS A INNER JOIN AFVV AS B ON B~AUFPL = A~AUFPL AND B~APLZL = A~APLZL WHERE A~AUFPL = '{aufpl}' ORDER BY A~VORNR
```

```sql
SELECT RSPOS, MATNR, WERKS, LGORT, BDMNG, ENMNG, MEINS, RGEKZ, KZEAR, XLOEK FROM RESB WHERE RSNUM = '{reserva}'
```

## Notificaciones

```sql
SELECT RUECK, RMZHL, VORNR, LMNGA, XMNGA, BUDAT, STOKZ, STZHL FROM AFRU WHERE AUFNR = '{orden}'
```

## Lista de materiales y hoja de ruta

```sql
SELECT A~STLNR, A~STLAL, B~IDNRK, B~MENGE, B~MEINS FROM MAST AS A INNER JOIN STPO AS B ON B~STLNR = A~STLNR WHERE A~MATNR = '{material}' AND A~WERKS = '{centro}' AND B~STLTY = 'M'
```

```sql
SELECT A~KTEXT, B~VORNR, B~ARBID, B~STEUS, B~LTXA1 FROM PLKO AS A INNER JOIN PLPO AS B ON B~PLNTY = A~PLNTY AND B~PLNNR = A~PLNNR WHERE A~PLNTY = '{tipo_hoja_ruta}' AND A~PLNNR = '{grupo_hoja_ruta}'
```

## Órdenes previsionales

```sql
SELECT PLNUM, MATNR, PLWRK, GSMNG, PSTTR, PEDTR, PAART, DISPO FROM PLAF WHERE MATNR = '{material}' AND PLWRK = '{centro}'
```
