# CO en ACDOCA y objetos de controlling

Solo para S/4HANA (en ECC no existe ACDOCA: costes en COEP y totales en COSP/COSS como tablas).
Verificado contra el diccionario de un S/4HANA 2023 (DD02L/DD03L). Ante la duda en otro release:
`SELECT FIELDNAME FROM DD03L WHERE TABNAME = 'ACDOCA' AND AS4LOCAL = 'A'`.

## Contenido
- Campos CO en ACDOCA
- Clases de coste en S/4HANA
- Objetos CO y prefijos de OBJNR
- Operaciones CO (VRGNG)
- Tabla o vista en S/4HANA

## Campos CO en ACDOCA

| Concepto | ACDOCA | Nota |
|---|---|---|
| Área de controlling | KOKRS | |
| Clase de coste | RACCT | No existe `KSTAR` en ACDOCA |
| Centro de coste / emisor | RCNTR / SCNTR | |
| Centro de beneficio / socio | PRCTR / PPRCTR | |
| Orden | AUFNR | |
| Elemento PEP | PS_PSP_PNR | Interno; el externo está en `PRPS-POSID` |
| Objeto CO | OBJNR | Prefijo = tipo de objeto |
| Clase de actividad | LSTAR | |
| Operación CO | VRGNG | Texto en `TJ01T` |
| Cantidad | MSL | No existe `MENGE` en ACDOCA |
| Objeto de rentabilidad | PAOBJNR | CO-PA |
| Posición CO | CO_BUZEI | |
| Importe moneda local | HSL | Con signo |

## Clases de coste en S/4HANA

- Son cuentas de mayor. `SKA1-GLACCOUNT_TYPE`: `P` costes primarios o ingresos, `S` costes
  secundarios, `X` cuenta de balance, `N` gastos e ingresos no empresariales, `C` cuenta monetaria.
- La categoría CO (`KATYP`: 01 primaria, 21 liquidación interna, 42 reparto, 43 imputación de
  actividad…) sigue en `CSKB`, por área de controlling y validez.

## Objetos CO y prefijos de OBJNR

| Prefijo | Objeto | Tabla maestra |
|---|---|---|
| KS | Centro de coste | CSKS |
| KL | Clase de actividad (centro de coste + actividad) | CSSL |
| OR | Orden | AUFK |
| PR | Elemento PEP | PRPS |
| NV | Operación de grafo | AFVC |
| VB | Posición de documento de ventas | VBAP |
| EO | Objeto de rentabilidad (CO-PA) | CE4… |
| AO | Objeto de reconciliación | ONRAO |

Otros prefijos: `SELECT A~OBART, A~TABNAME, B~TXT20 FROM TBO00 AS A INNER JOIN TBO01 AS B ON B~OBART = A~OBART WHERE B~SPRAS = '{idioma}'`.

## Operaciones CO (VRGNG)

| VRGNG | Texto |
|---|---|
| COIN | Contabilización directa desde contabilidad financiera |
| KOAO | Liquidación real |
| RKIU | Subreparto de gastos generales real (reparto) |
| RKIV | Distribución de gastos generales real |
| RKL | Facturación de actividad real |
| RKU1 | Traspaso de costes |
| KAMV | Imputación de costes manual |

## Tabla o vista en S/4HANA

| Objeto | Tipo | Para leer |
|---|---|---|
| ACDOCA, CSKS, CSKT, CEPC, CEPCT, AUFK, COBRA, COBRB, CSKB, CSLA, T811C, T811S | Tabla | directo |
| COSP, COSS (totales) | Vista de compatibilidad | preferir ACDOCA |
| COEP (posiciones) | Tabla con objeto de reemplazo (lectura va a ACDOCA) | preferir ACDOCA |
