# Consultas RE-FX verificadas

Para la tool `GetSqlQuery` del servidor MCP `sap-adt` (solo lectura). Cada consulta se ejecutó en un
S/4HANA 2023. Reemplazar solo los `{marcadores}`; el número de contrato va con ceros a la izquierda
(13 posiciones). El SQL libre de ADT usa sintaxis ABAP SQL: con alias de tabla se escribe `A~CAMPO`
(`A.CAMPO` corta la sentencia) y no acepta líneas de más de 255 caracteres. `{idioma}` = clave de
idioma de una letra (`S` español, `E` inglés…).

Cada consulta va en UNA sola línea de 200 caracteres como máximo, contando los valores ya reemplazados: en ECC (SAP_BASIS 7.50) el SQL libre
de ADT une las líneas sin espacio (`FROM DD02L` + `WHERE` → `DD02LWHERE`) y una línea más larga falla;
en S/4HANA el mismo formato funciona.

## Contenido
- Del número del contrato a INTRENO
- Contrato
- Condiciones
- Flujo de caja
- Interlocutores y valoración

## Del número del contrato a INTRENO

```sql
SELECT INTRENO, OBJTYPE, OBJNR FROM VICAINTRENO WHERE BUKRS = '{sociedad}' AND RECNNR = '{contrato}'
```

## Contrato

```sql
SELECT RECNNR, RECNTYPE, RECNTXT, RECNBEG, RECNENDABS, RECNDACTIV, INTRENO FROM VICNCN WHERE BUKRS = '{sociedad}' AND RECNNR = '{contrato}'
```

Texto de la clase de contrato:

```sql
SELECT SMVART, XMBEZ FROM TIV2F WHERE SPRAS = '{idioma}' AND SMVART = '{clase_contrato}'
```

## Condiciones

```sql
SELECT CONDTYPE, CONDVALIDFROM, CONDVALIDTO, UNITPRICE, CONDCURR, CONDGUID FROM VICDCOND WHERE INTRENO = '{intreno}'
```

Texto de los tipos de condición:

```sql
SELECT CONDTYPE, XCONDTYPEM FROM TIVCDCONDTYPET WHERE SPRAS = '{idioma}'
```

## Flujo de caja

Por vencimiento, con el tipo de condición de cada posición:

```sql
SELECT B~CONDTYPE, A~DFAELL, A~FLOWTYPE, A~LCNETAMOUNT, A~LCGROSSAMOUNT FROM VICDCFPAY AS A INNER JOIN VICDCOND AS B ON B~CONDGUID = A~CONDGUID WHERE A~INTRENO = '{intreno}' ORDER BY A~DFAELL
```

## Interlocutores y valoración

```sql
SELECT PARTNER, ROLE, VALIDFROM, VALIDTO FROM VIBPOBJREL WHERE INTRENO = '{intreno}'
```

```sql
SELECT VALIDFROM, VALIDTO, CERULE, CONSBEG, POSTBEG, ASSETOBJNR, INTERESTRATE, STATUSRULE FROM VICERULE WHERE INTRENO = '{intreno}'
```
