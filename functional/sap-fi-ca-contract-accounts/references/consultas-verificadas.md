# Consultas FI-CA verificadas

Para la tool `GetSqlQuery` del servidor MCP `sap-adt` (solo lectura). Cada consulta se ejecutó en un
S/4HANA 2023 con FI-CA. Reemplazar solo los `{marcadores}`: cuenta contrato y documento con ceros a la
izquierda (12 posiciones), interlocutor con 10. El SQL libre de ADT usa sintaxis ABAP SQL: con alias de
tabla se escribe `A~CAMPO` (`A.CAMPO` corta la sentencia). `{idioma}` = clave de idioma de una letra
(`S` español, `E` inglés…): la del usuario. `{area}` = área de aplicación (`APPLK` del documento).

Cada consulta va en UNA sola línea de 200 caracteres como máximo, contando los valores ya reemplazados:
en ECC (SAP_BASIS 7.50) el SQL libre de ADT une las líneas sin espacio y una línea más larga falla; en
S/4HANA el mismo formato funciona.

**Las tablas FI-CA son enormes:** todas las consultas de abajo filtran por la clave o por un campo con
índice (`VKONT`, `GPART`, `AUGBL`, `ABWBL` en DFKKOP). No agregues búsquedas por otros campos sin uno de
esos filtros, ni `COUNT`/`GROUP BY` sobre DFKKOP, DFKKKO o DFKKLOCKS.

## Contenido
- Sistema y variante
- Cuenta contrato
- Documento
- Partidas de una cuenta o un interlocutor
- Compensación
- Plan de pagos a plazos
- Bloqueos
- Reclamación
- Lotes de pagos y devoluciones
- Operaciones, textos y eventos

## Sistema y variante

```sql
SELECT COMPONENT, RELEASE, EXTRELEASE FROM CVERS WHERE COMPONENT IN ( 'SAP_BASIS', 'IS-PS-CA', 'IS-UT', 'FI-CAX' )
```

```sql
SELECT OPBEL, APPLK, BLART, HERKF, BUDAT FROM DFKKKO WHERE OPBEL = '{documento}'
```

`APPLK` dice la variante (P gestión pública, R suministradora, S FICAx…).

## Cuenta contrato

```sql
SELECT VKONT, APPLK, VKTYP, VKBEZ, ERDAT, LOEVM FROM FKKVK WHERE VKONT = '{cuenta_contrato}'
```

```sql
SELECT VKONT, GPART, OPBUK, STDBK, MAHNV, EZAWE, AZAWE, ABWRE, ABWVK, STRAT FROM FKKVKP WHERE VKONT = '{cuenta_contrato}'
```

Cuentas contrato de un interlocutor:

```sql
SELECT VKONT, OPBUK, STDBK, MAHNV FROM FKKVKP WHERE GPART = '{interlocutor}'
```

## Documento

```sql
SELECT OPBEL, APPLK, BLART, HERKF, BUDAT, BLDAT, CPUDT, ERNAM, WAERS, XBLNR, STBEL FROM DFKKKO WHERE OPBEL = '{documento}'
```

```sql
SELECT OPUPW, OPUPK, OPUPZ, BUKRS, GPART, VKONT, HVORG, TVORG, HKONT, BETRH, FAEDN, AUGST, STAKZ FROM DFKKOP WHERE OPBEL = '{documento}'
```

## Partidas de una cuenta o un interlocutor

Partidas abiertas de una cuenta contrato (`AUGST` vacío; las de `STAKZ` informado son estadísticas):

```sql
SELECT OPBEL, OPUPW, OPUPK, HVORG, TVORG, BETRH, WAERS, FAEDN, STAKZ FROM DFKKOP WHERE VKONT = '{cuenta_contrato}' AND AUGST = ' '
```

Partidas abiertas de un interlocutor (todas sus cuentas):

```sql
SELECT OPBEL, OPUPK, VKONT, HVORG, TVORG, BETRH, FAEDN, STAKZ FROM DFKKOP WHERE GPART = '{interlocutor}' AND AUGST = ' '
```

## Compensación

Con qué se compensó una partida:

```sql
SELECT OPBEL, OPUPK, AUGST, AUGDT, AUGBL, AUGRD, AUGBT FROM DFKKOP WHERE OPBEL = '{documento}'
```

Qué partidas compensó un documento (de pago, por ejemplo):

```sql
SELECT OPBEL, OPUPK, VKONT, HVORG, BETRH, AUGDT, AUGRD FROM DFKKOP WHERE AUGBL = '{documento_compensacion}'
```

Historial de compensaciones y anulaciones de un documento:

```sql
SELECT OPBEL, OPUPW, OPUPK, AUGBL, STBLG, AUGDT, STDAT FROM DFKKRAPT WHERE OPBEL = '{documento}'
```

Texto de los motivos de compensación:

```sql
SELECT AUGRD, TXT50 FROM TFK001AT WHERE SPRAS = '{idioma}'
```

## Plan de pagos a plazos

Partidas originales incluidas en un plan (`ABWBL` = número del plan):

```sql
SELECT OPBEL, OPUPK, VKONT, BETRH, FAEDN, AUGST FROM DFKKOP WHERE ABWBL = '{plan}' AND ABWTP = 'R'
```

Planes de una cuenta contrato:

```sql
SELECT ABWBL, OPBEL, OPUPK, BETRH, AUGST FROM DFKKOP WHERE VKONT = '{cuenta_contrato}' AND ABWTP = 'R'
```

## Bloqueos

Bloqueos de una cuenta contrato para un interlocutor (`LOOBJ1` = cuenta contrato + interlocutor):

```sql
SELECT LOTYP, PROID, LOCKR, FDATE, TDATE FROM DFKKLOCKS WHERE LOOBJ1 = '{cuenta_contrato}{interlocutor}' AND LOTYP = '06'
```

Textos de procesos y de tipos de objeto bloqueado:

```sql
SELECT PROID, PTEXT FROM TFK080FT WHERE SPRAS = '{idioma}'
```

```sql
SELECT LOTYP, LOTXT FROM TFK080BT WHERE SPRAS = '{idioma}'
```

## Reclamación

Avisos de una ejecución de reclamación para un interlocutor (`FKKMAKO` se lee por ejecución):

```sql
SELECT VKONT, MAZAE, MAHNV, MAHNS, MSALM, WAERS, AUSDT, XMSTO FROM FKKMAKO WHERE LAUFD = '{fecha_ejecucion}' AND LAUFI = '{id_ejecucion}' AND GPART = '{interlocutor}'
```

Texto de los bloqueos de reclamación:

```sql
SELECT MANSP, STEXT FROM TFK047ST WHERE SPRAS = '{idioma}'
```

## Lotes de pagos y devoluciones

```sql
SELECT KEYZ1, BUDAT, ANZPO, WAERS, HERKF, BLART, AUGRD FROM DFKKZK WHERE KEYZ1 = '{lote_pagos}'
```

```sql
SELECT POSZA, BETRZ, WAERS, SELT1, SELW1, OPBEL, XKLAE FROM DFKKZP WHERE KEYZ1 = '{lote_pagos}'
```

```sql
SELECT POSRA, BETRR, RLGRD, OPBEL, RLBEL FROM DFKKRP WHERE KEYR1 = '{lote_devoluciones}'
```

Devoluciones de una cuenta contrato (`DFKKRH`, la clave empieza por cuenta e interlocutor):

```sql
SELECT RLBEL, OPBEL, URBEL, KEYR1, POSRA FROM DFKKRH WHERE VKONT = '{cuenta_contrato}' AND GPART = '{interlocutor}'
```

## Operaciones, textos y eventos

```sql
SELECT HVORG, TXT30 FROM TFKHVOT WHERE SPRAS = '{idioma}' AND APPLK = '{area}' AND HVORG = '{operacion_principal}'
```

```sql
SELECT TVORG, TXT30 FROM TFKTVOT WHERE SPRAS = '{idioma}' AND APPLK = '{area}' AND HVORG = '{operacion_principal}'
```

Módulos que el cliente agregó a un evento (FQEVENTS):

```sql
SELECT FBEVE, FUNCC, APPLK FROM TFKFBC WHERE FBEVE = '{evento}'
```

Eventos que admiten una función BRF+ (ver skill sap-brfplus):

```sql
SELECT FBEVE, FUNCM FROM TFKFBM WHERE XBRFGEN = 'X'
```
