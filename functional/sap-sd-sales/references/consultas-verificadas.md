# Consultas SD verificadas

Para la tool `GetSqlQuery` del servidor MCP `sap-adt` (solo lectura). Cada consulta se ejecutó en un
S/4HANA 2023. Reemplazar solo los `{marcadores}`; documentos y clientes van con ceros a la izquierda
(10 posiciones). El SQL libre de ADT usa sintaxis ABAP SQL: con alias de tabla se escribe `A~CAMPO`
(`A.CAMPO` corta la sentencia) y no acepta líneas de más de 255 caracteres. `{idioma}` = clave de
idioma de una letra (`S` español, `E` inglés…): la del usuario.

## Contenido
- Pedido y posiciones con su estado
- Flujo de documentos
- Condiciones de precio
- Entrega y factura
- Crédito del cliente

## Pedido y posiciones con su estado

```sql
SELECT VBELN, AUART, VKORG, VTWEG, SPART, KUNNR, ERDAT, NETWR, WAERK, LIFSK, FAKSK, GBSTK, LFSTK, ABSTK, CMGST, FKSAK, KNUMV
  FROM VBAK
 WHERE VBELN = '{pedido}'
```

```sql
SELECT POSNR, MATNR, WERKS, KWMENG, PSTYV, ABGRU, NETWR, GBSTA, LFSTA, ABSTA, FKSAA
  FROM VBAP
 WHERE VBELN = '{pedido}'
```

## Flujo de documentos

Documentos siguientes de un pedido (entregas, facturas, devoluciones…):

```sql
SELECT VBELV, POSNV, VBELN, POSNN, VBTYP_V, VBTYP_N, RFMNG
  FROM VBFA
 WHERE VBELV = '{pedido}'
```

## Condiciones de precio

Con el `KNUMV` del pedido o de la factura:

```sql
SELECT KPOSN, STUNR, KSCHL, KBETR, KWERT, WAERS, KINAK
  FROM PRCD_ELEMENTS
 WHERE KNUMV = '{knumv}'
 ORDER BY KPOSN, STUNR
```

## Entrega y factura

```sql
SELECT VBELN, GBSTK, WBSTK, FKSTK FROM LIKP WHERE VBELN = '{entrega}'
```

```sql
SELECT VBELN, FKART, FKDAT, KUNAG, NETWR, RFBSK, FKSTO, SFAKN
  FROM VBRK
 WHERE VBELN = '{factura}'
```

## Crédito del cliente

```sql
SELECT PARTNER, CREDIT_SGMNT, CREDIT_LIMIT, XBLOCKED, LIMIT_VALID_DATE
  FROM UKMBP_CMS_SGM
 WHERE PARTNER = '{business_partner}'
```

Texto de la clase de pedido:

```sql
SELECT AUART, BEZEI FROM TVAKT WHERE SPRAS = '{idioma}' AND AUART = '{clase_pedido}'
```
