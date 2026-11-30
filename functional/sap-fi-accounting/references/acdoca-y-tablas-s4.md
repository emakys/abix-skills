# ACDOCA y tablas FI en S/4HANA

Solo para S/4HANA (en ECC no existe ACDOCA: posiciones en BSEG, totales en GLT0/FAGLFLEXT). Verificado
contra el diccionario de un S/4HANA 2023 (DD02L/DD03L). Si el sistema es otro release,
confirmar un campo dudoso con `SELECT FIELDNAME FROM DD03L WHERE TABNAME = 'ACDOCA' AND AS4LOCAL = 'A'`.

## Contenido
- Mapa de campos BSEG/BKPF → ACDOCA
- Qué está solo en BKPF o en BSEG
- Tabla o vista en S/4HANA
- Ledgers, importes y monedas
- Anulaciones

## Mapa de campos BSEG/BKPF → ACDOCA

| Concepto | ECC (BSEG/BKPF) | ACDOCA |
|---|---|---|
| Sociedad | BUKRS | RBUKRS |
| Cuenta de mayor | HKONT | RACCT |
| Importe moneda local | DMBTR | HSL |
| Importe moneda del documento | WRBTR | TSL |
| Importe moneda de grupo | — | KSL |
| Moneda del documento | WAERS (BKPF) | RWCUR |
| Moneda local | — | RHCUR |
| Debe/Haber | SHKZG | DRCRK |
| Período contable | MONAT (BKPF) | POPER |
| Centro de coste | KOSTL | RCNTR |
| Área funcional | FKBER | RFAREA |
| Posición | BUZEI | BUZEI (y DOCLN, 6 posiciones) |
| Sin cambio de nombre | BELNR, GJAHR, BUDAT, BLDAT, BLART, BSCHL, KOART, LIFNR, KUNNR, AUFNR, PRCTR, SEGMENT, ANLN1, MATNR, MWSKZ, ZUONR, SGTXT, UMSKZ, AUGDT, AUGBL, USNAM | igual |

`RACCT`, `LIFNR` y `KUNNR` se guardan con ceros a la izquierda (10 posiciones): `'0000400000'`.

## Qué está solo en BKPF o en BSEG

| Dato | Dónde |
|---|---|
| Referencia (`XBLNR`), texto de cabecera (`BKTXT`), hora de entrada (`CPUDT`) | BKPF |
| Documento de anulación (`STBLG`, `STJAH`), clave de referencia (`AWKEY`) | BKPF |
| Condición de pago (`ZTERM`), fecha base (`ZFBDT`), días (`ZBD1T`) | BSEG |
| Vía de pago (`ZLSCH`), bloqueo de pago (`ZLSPR`) | BSEG |
| Vencimiento neto (`NETDT`) | ACDOCA y BSEG |

Unir por `RBUKRS`/`BUKRS`, `BELNR`, `GJAHR` (y `BUZEI` con BSEG).

## Tabla o vista en S/4HANA

| Objeto | Tipo en S/4HANA | Para leer |
|---|---|---|
| ACDOCA, BKPF, BSEG, REGUH, REGUP, T001B | Tabla | directo |
| BSIK, BSAK, BSID, BSAD, BSIS, BSAS, GLT0 | Vista de compatibilidad | preferir ACDOCA |
| FAGLFLEXA, COEP | Tabla con objeto de reemplazo (la lectura va a ACDOCA) | preferir ACDOCA |

## Ledgers, importes y monedas

- El ledger principal es el marcado `XLEADING = 'X'` en `FINSC_LEDGER` (normalmente `0L`). Sin filtrar
  `RLDNR`, cada posición se repite por ledger y los totales se multiplican.
- `HSL`, `TSL` y `KSL` llevan signo: Haber negativo, Debe positivo. El saldo es `SUM( HSL )`.
- Partida abierta: `AUGDT = '00000000'` (sin fecha de compensación).

## Anulaciones

- BKPF: `STBLG`/`STJAH` apuntan al documento de anulación.
- ACDOCA: `XREVERSED = 'X'` (posición anulada) y `XREVERSING = 'X'` (posición que anula). `XTRUEREV`
  indica anulación verdadera (sin movimiento de importes Debe/Haber).
