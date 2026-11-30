# Consultas MM verificadas

Para la tool `GetSqlQuery` del servidor MCP `sap-adt` (solo lectura). Cada consulta se ejecutó en un
S/4HANA 2023. Reemplazar solo los `{marcadores}`; pedidos, materiales y proveedores van con ceros a la
izquierda cuando son numéricos. El SQL libre de ADT usa sintaxis ABAP SQL: con alias de tabla se
escribe `A~CAMPO` (`A.CAMPO` corta la sentencia) y no acepta líneas de más de 255 caracteres.
`{idioma}` = clave de idioma de una letra (`S` español, `E` inglés…): la del usuario.

## Contenido
- Pedido, posiciones e historial
- Solicitud de pedido
- Movimientos de mercancía
- Stock y valoración
- Factura
- Períodos MM y clases de movimiento

## Pedido, posiciones e historial

```sql
SELECT EBELN, BSART, BUKRS, EKORG, EKGRP, LIFNR, BEDAT, FRGGR, FRGSX, FRGKE, FRGZU, LOEKZ
  FROM EKKO
 WHERE EBELN = '{pedido}'
```

```sql
SELECT EBELP, MATNR, WERKS, LGORT, MENGE, MEINS, NETPR, PEINH, PSTYP, KNTTP, ELIKZ, EREKZ, LOEKZ
  FROM EKPO
 WHERE EBELN = '{pedido}'
```

Qué se recibió (`VGABE` 1) y qué se facturó (`VGABE` 2) por posición:

```sql
SELECT EBELP, VGABE, SUM( MENGE ) AS CANTIDAD, SUM( DMBTR ) AS IMPORTE
  FROM EKBE
 WHERE EBELN = '{pedido}'
 GROUP BY EBELP, VGABE
 ORDER BY EBELP, VGABE
```

## Solicitud de pedido

```sql
SELECT BNFPO, BSART, MATNR, WERKS, MENGE, FRGKZ, FRGZU, STATU, EBELN, EBELP, LOEKZ
  FROM EBAN
 WHERE BANFN = '{solicitud}'
```

## Movimientos de mercancía

```sql
SELECT MBLNR, MJAHR, ZEILE, BWART, MATNR, WERKS, LGORT, MENGE, MEINS, DMBTR, SHKZG, BUDAT, CANCELLED, SMBLN
  FROM MATDOC
 WHERE EBELN = '{pedido}' AND RECORD_TYPE = 'MDOC'
```

## Stock y valoración

```sql
SELECT WERKS, LGORT, LABST, INSME, SPEME
  FROM MARD
 WHERE MATNR = '{material}'
```

```sql
SELECT BWKEY, BWTAR, LBKUM, SALK3, VPRSV, STPRS, VERPR, PEINH
  FROM MBEW
 WHERE MATNR = '{material}'
```

## Factura

```sql
SELECT BELNR, GJAHR, BUKRS, LIFNR, BUDAT, XBLNR, RMWWR, WAERS, RBSTAT, ZLSPR
  FROM RBKP
 WHERE BELNR = '{factura}' AND GJAHR = '{ejercicio}'
```

```sql
SELECT BUZEI, EBELN, EBELP, MATNR, MENGE, WRBTR, SHKZG
  FROM RSEG
 WHERE BELNR = '{factura}' AND GJAHR = '{ejercicio}'
```

## Períodos MM y clases de movimiento

```sql
SELECT BUKRS, LFGJA, LFMON, VMGJA, VMMON FROM MARV WHERE BUKRS = '{sociedad}'
```

```sql
SELECT BWART, SOBKZ, KZBEW, BTEXT FROM T156T WHERE SPRAS = '{idioma}' AND BWART = '{clase_movimiento}'
```
