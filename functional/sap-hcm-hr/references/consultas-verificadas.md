# Consultas HCM verificadas

Para la tool `GetSqlQuery` del servidor MCP `sap-adt` (solo lectura). Cada consulta se ejecutó en un
S/4HANA 2023. Reemplazar solo los `{marcadores}`; el número de personal va con ceros a la izquierda
(8 posiciones) y las fechas como `AAAAMMDD`. El SQL libre de ADT usa sintaxis ABAP SQL: con alias de
tabla se escribe `A~CAMPO` (`A.CAMPO` corta la sentencia) y no acepta líneas de más de 255 caracteres.
`{idioma}` = clave de idioma de una letra (`S` español, `E` inglés…): en HCM el campo es `SPRSL`.

Son datos personales: traer solo los campos necesarios.

Cada consulta va en UNA sola línea de 200 caracteres como máximo, contando los valores ya reemplazados: en ECC (SAP_BASIS 7.50) el SQL libre
de ADT une las líneas sin espacio (`FROM DD02L` + `WHERE` → `DD02LWHERE`) y una línea más larga falla;
en S/4HANA el mismo formato funciona.

## Contenido
- Asignación y estado vigentes
- Medidas
- Estructura organizativa
- Nómina
- Customizing por país

## Asignación y estado vigentes

```sql
SELECT PERNR, BEGDA, ENDDA, BUKRS, WERKS, BTRTL, PERSG, PERSK, ABKRS, KOSTL, ORGEH, PLANS FROM PA0001 WHERE PERNR = '{numero_personal}' AND BEGDA <= '{fecha}' AND ENDDA >= '{fecha}'
```

```sql
SELECT PERNR, BEGDA, ENDDA, MASSN, MASSG, STAT2 FROM PA0000 WHERE PERNR = '{numero_personal}' AND BEGDA <= '{fecha}' AND ENDDA >= '{fecha}'
```

## Medidas

Historial de medidas con su texto:

```sql
SELECT A~BEGDA, A~ENDDA, A~MASSN, B~MNTXT, A~MASSG, A~STAT2 FROM PA0000 AS A INNER JOIN T529T AS B ON B~MASSN = A~MASSN WHERE A~PERNR = '{numero_personal}' AND B~SPRSL = '{idioma}' ORDER BY A~BEGDA
```

## Estructura organizativa

Unidad organizativa y sus posiciones (relación `B 003`):

```sql
SELECT RSIGN, RELAT, SCLAS, SOBID, BEGDA, ENDDA FROM HRP1001 WHERE PLVAR = '01' AND OTYPE = 'O' AND OBJID = '{unidad}' AND ENDDA >= '{fecha}'
```

```sql
SELECT STEXT FROM HRP1000 WHERE PLVAR = '01' AND OTYPE = 'O' AND OBJID = '{unidad}' AND ENDDA >= '{fecha}' AND LANGU = '{idioma}'
```

## Nómina

```sql
SELECT SEQNR, ABKRS, FPPER, INPER, FPBEG, FPEND, PAYDT, SRTZA, VOID FROM HRPY_RGDIR WHERE PERNR = '{numero_personal}' ORDER BY SEQNR DESCENDING
```

## Customizing por país

```sql
SELECT LGART, LGTXT, KZTXT FROM T512T WHERE MOLGA = '{molga}' AND SPRSL = '{idioma}' AND LGART = '{concepto}'
```

```sql
SELECT STATV, TEXT1 FROM T529U WHERE STATN = '2' AND SPRSL = '{idioma}'
```
