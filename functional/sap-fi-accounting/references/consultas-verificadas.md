# Consultas FI verificadas

Para la tool `GetSqlQuery` del servidor MCP `sap-adt` (solo lectura). Cada consulta se ejecutó en un
S/4HANA 2023. Reemplazar solo los `{marcadores}`; los números de cuenta, proveedor y cliente van con
ceros a la izquierda (10 posiciones). El SQL libre de ADT usa sintaxis ABAP SQL: con alias de tabla
se escribe `A~CAMPO` (con `A.CAMPO` el punto corta la sentencia: "Only one SELECT statement is allowed")
y no acepta líneas de más de 255 caracteres. `{idioma}` = clave de idioma de una letra (`S` español, `E` inglés, `P` portugués…): la del usuario.

En ECC (sin ACDOCA) las posiciones se leen de BSEG con sus nombres clásicos (`HKONT`, `DMBTR`,
`WRBTR`, `SHKZG`) y no hay ledger `RLDNR`.

Cada consulta va en UNA sola línea de 200 caracteres como máximo, contando los valores ya reemplazados: en ECC (SAP_BASIS 7.50) el SQL libre
de ADT une las líneas sin espacio (`FROM DD02L` + `WHERE` → `DD02LWHERE`) y una línea más larga falla;
en S/4HANA el mismo formato funciona.

## Contenido
- Documento contable: cabecera, posiciones y condiciones de pago
- Partidas abiertas de acreedor y de deudor
- Saldo de una cuenta por período
- Períodos contables abiertos
- Clases de documento y claves de contabilización del sistema
- Programa de pagos (F110)

## Documento contable

```sql
SELECT BUKRS, BELNR, GJAHR, BLART, BUDAT, BLDAT, XBLNR, BKTXT, WAERS, USNAM, CPUDT, STBLG, STJAH, AWKEY FROM BKPF WHERE BUKRS = '{sociedad}' AND BELNR = '{documento}' AND GJAHR = '{ejercicio}'
```

```sql
SELECT BUZEI, BSCHL, KOART, RACCT, DRCRK, HSL, TSL, RWCUR, LIFNR, KUNNR, RCNTR, AUGDT FROM ACDOCA WHERE RLDNR = '0L' AND RBUKRS = '{sociedad}' AND GJAHR = '{ejercicio}' AND BELNR = '{documento}'
```

Condiciones de pago y bloqueo (no están en ACDOCA):

```sql
SELECT BUZEI, ZTERM, ZFBDT, ZBD1T, ZLSCH, ZLSPR FROM BSEG WHERE BUKRS = '{sociedad}' AND BELNR = '{documento}' AND GJAHR = '{ejercicio}'
```

## Partidas abiertas

```sql
SELECT BELNR, GJAHR, BUZEI, BLART, BUDAT, NETDT, HSL, TSL, RWCUR, ZUONR, SGTXT FROM ACDOCA WHERE RLDNR = '0L' AND RBUKRS = '{sociedad}' AND LIFNR = '{proveedor}' AND KOART = 'K' AND AUGDT = '00000000'
```

```sql
SELECT BELNR, GJAHR, BUZEI, BLART, BUDAT, NETDT, HSL, TSL, RWCUR, ZUONR, SGTXT FROM ACDOCA WHERE RLDNR = '0L' AND RBUKRS = '{sociedad}' AND KUNNR = '{cliente}' AND KOART = 'D' AND AUGDT = '00000000'
```

En ECC (sin ACDOCA), posiciones del documento y partidas abiertas de acreedor (`BSID` para deudor):

```sql
SELECT BUZEI, BSCHL, KOART, HKONT, SHKZG, DMBTR, WRBTR, LIFNR, KUNNR, KOSTL, ZUONR, AUGDT FROM BSEG WHERE BUKRS = '{sociedad}' AND BELNR = '{documento}' AND GJAHR = '{ejercicio}'
```

```sql
SELECT BELNR, GJAHR, BUZEI, BLART, BUDAT, ZFBDT, SHKZG, DMBTR, WRBTR, WAERS, ZUONR FROM BSIK WHERE BUKRS = '{sociedad}' AND LIFNR = '{proveedor}'
```

## Saldo de una cuenta por período

```sql
SELECT POPER, SUM( HSL ) AS SALDO FROM ACDOCA WHERE RLDNR = '0L' AND RBUKRS = '{sociedad}' AND GJAHR = '{ejercicio}' AND RACCT = '{cuenta}' GROUP BY POPER ORDER BY POPER
```

## Períodos contables abiertos

`T001B` se lee por variante de períodos, no por sociedad: primero la variante de la sociedad.

```sql
SELECT BUKRS, OPVAR FROM T001 WHERE BUKRS = '{sociedad}'
```

```sql
SELECT MKOAR, BKONT, VKONT, FRYE1, FRPE1, TOYE1, TOPE1, FRYE2, FRPE2, TOYE2, TOPE2 FROM T001B WHERE BUKRS = '{variante}'
```

`MKOAR` = clase de cuenta (`+` todas, `S` mayor, `K` acreedores, `D` deudores, `A` activos);
intervalo 1 = desde `FRYE1`/`FRPE1` hasta `TOYE1`/`TOPE1`.

## Clases de documento y claves del sistema

```sql
SELECT A~BLART, B~LTEXT, A~NUMKR, A~STBLA FROM T003 AS A INNER JOIN T003T AS B ON B~BLART = A~BLART WHERE B~SPRAS = '{idioma}'
```

```sql
SELECT A~BSCHL, A~SHKZG, A~KOART, B~LTEXT FROM TBSL AS A INNER JOIN TBSLT AS B ON B~BSCHL = A~BSCHL WHERE B~SPRAS = '{idioma}' AND B~UMSKZ = ' '
```

## Programa de pagos (F110)

```sql
SELECT LAUFD, LAUFI, ZBUKR, LIFNR, KUNNR, VBLNR, RBETR, WAERS, RZAWE FROM REGUH WHERE LAUFD = '{fecha_ejecucion}' AND LAUFI = '{identificador}' AND XVORL = ' '
```

`XVORL = 'X'` son las propuestas; `' '` la ejecución real. `VBLNR` es el documento de pago.
