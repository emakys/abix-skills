# Consultas RE-FX verificadas

Para la tool `GetSqlQuery` del servidor MCP `sap-adt` (solo lectura). Cada consulta se ejecutó en un
S/4HANA 2023. Reemplazar solo los `{marcadores}`; el número de contrato va con ceros a la izquierda
(13 posiciones). El SQL libre de ADT usa sintaxis ABAP SQL: con alias de tabla se escribe `A~CAMPO`
(`A.CAMPO` corta la sentencia) y no acepta líneas de más de 255 caracteres. `{idioma}` = clave de
idioma de una letra (`S` español, `E` inglés…).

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
SELECT A~RECNNR, A~RECNTYPE, B~XMBEZ, A~RECNTXT, A~RECNBEG, A~RECNENDABS, A~RECNDACTIV, A~INTRENO
  FROM VICNCN AS A LEFT OUTER JOIN TIV2F AS B ON B~SMVART = A~RECNTYPE AND B~SPRAS = '{idioma}'
 WHERE A~BUKRS = '{sociedad}' AND A~RECNNR = '{contrato}'
```

## Condiciones

```sql
SELECT A~CONDTYPE, B~XCONDTYPEM, A~CONDVALIDFROM, A~CONDVALIDTO, A~UNITPRICE, A~CONDCURR, A~CONDGUID
  FROM VICDCOND AS A LEFT OUTER JOIN TIVCDCONDTYPET AS B ON B~CONDTYPE = A~CONDTYPE AND B~SPRAS = '{idioma}'
 WHERE A~INTRENO = '{intreno}'
```

## Flujo de caja

Por vencimiento, con el tipo de condición de cada posición:

```sql
SELECT B~CONDTYPE, A~DFAELL, A~DBERVON, A~DBERBIS, A~FLOWTYPE, A~LCNETAMOUNT, A~LCGROSSAMOUNT, A~CONDCURR
  FROM VICDCFPAY AS A INNER JOIN VICDCOND AS B ON B~CONDGUID = A~CONDGUID
 WHERE A~INTRENO = '{intreno}'
 ORDER BY A~DFAELL
```

## Interlocutores y valoración

```sql
SELECT PARTNER, ROLE, VALIDFROM, VALIDTO FROM VIBPOBJREL WHERE INTRENO = '{intreno}'
```

```sql
SELECT VALIDFROM, VALIDTO, CERULE, CONSBEG, POSTBEG, ASSETOBJNR, INTERESTRATE, STATUSRULE
  FROM VICERULE
 WHERE INTRENO = '{intreno}'
```
