# Consultas HCM verificadas

Para la tool `GetSqlQuery` del servidor MCP `sap-adt` (solo lectura). Cada consulta se ejecutó en un
S/4HANA 2023. Reemplazar solo los `{marcadores}`; el número de personal va con ceros a la izquierda
(8 posiciones) y las fechas como `AAAAMMDD`. El SQL libre de ADT usa sintaxis ABAP SQL: con alias de
tabla se escribe `A~CAMPO` (`A.CAMPO` corta la sentencia) y no acepta líneas de más de 255 caracteres.
`{idioma}` = clave de idioma de una letra (`S` español, `E` inglés…): en HCM el campo es `SPRSL`.

Son datos personales: traer solo los campos necesarios.

## Contenido
- Asignación y estado vigentes
- Medidas
- Estructura organizativa
- Nómina
- Customizing por país

## Asignación y estado vigentes

```sql
SELECT PERNR, BEGDA, ENDDA, BUKRS, WERKS, BTRTL, PERSG, PERSK, ABKRS, KOSTL, ORGEH, PLANS
  FROM PA0001
 WHERE PERNR = '{numero_personal}' AND BEGDA <= '{fecha}' AND ENDDA >= '{fecha}'
```

```sql
SELECT PERNR, BEGDA, ENDDA, MASSN, MASSG, STAT2
  FROM PA0000
 WHERE PERNR = '{numero_personal}' AND BEGDA <= '{fecha}' AND ENDDA >= '{fecha}'
```

## Medidas

Historial de medidas con su texto:

```sql
SELECT A~BEGDA, A~ENDDA, A~MASSN, B~MNTXT, A~MASSG, A~STAT2
  FROM PA0000 AS A INNER JOIN T529T AS B ON B~MASSN = A~MASSN
 WHERE A~PERNR = '{numero_personal}' AND B~SPRSL = '{idioma}'
 ORDER BY A~BEGDA
```

## Estructura organizativa

Unidad organizativa y sus posiciones (relación `B 003`):

```sql
SELECT A~OBJID, A~STEXT, B~RSIGN, B~RELAT, B~SCLAS, B~SOBID
  FROM HRP1000 AS A INNER JOIN HRP1001 AS B ON B~PLVAR = A~PLVAR AND B~OTYPE = A~OTYPE AND B~OBJID = A~OBJID
 WHERE A~PLVAR = '01' AND A~OTYPE = 'O' AND A~OBJID = '{unidad}' AND A~ENDDA >= '{fecha}' AND B~ENDDA >= '{fecha}'
```

## Nómina

```sql
SELECT SEQNR, ABKRS, FPPER, INPER, FPBEG, FPEND, PAYDT, SRTZA, VOID
  FROM HRPY_RGDIR
 WHERE PERNR = '{numero_personal}'
 ORDER BY SEQNR DESCENDING
```

## Customizing por país

```sql
SELECT LGART, LGTXT, KZTXT FROM T512T WHERE MOLGA = '{molga}' AND SPRSL = '{idioma}' AND LGART = '{concepto}'
```

```sql
SELECT STATV, TEXT1 FROM T529U WHERE STATN = '2' AND SPRSL = '{idioma}'
```
