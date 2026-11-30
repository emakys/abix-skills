# Claves de contabilización, clases de documento y errores FI

Las claves y clases estándar se verificaron en un S/4HANA 2023 (`TBSL`, `T003T`). Cada cliente puede
agregar o cambiar clases de documento: para un sistema concreto, leerlas con las consultas de
`consultas-verificadas.md`.

## Contenido
- Claves de contabilización estándar
- Clases de documento estándar
- Dónde mirar según el error

## Claves de contabilización estándar

| Clave | Debe/Haber | Cuenta | Uso típico |
|---|---|---|---|
| 01 | Debe | Deudor | Factura |
| 11 | Haber | Deudor | Abono |
| 15 | Haber | Deudor | Cobro |
| 09 / 19 | Debe / Haber | Deudor | Operación con indicador CME (anticipos, garantías) |
| 21 | Debe | Acreedor | Abono |
| 25 | Debe | Acreedor | Pago |
| 31 | Haber | Acreedor | Factura |
| 29 / 39 | Debe / Haber | Acreedor | Operación con indicador CME |
| 40 / 50 | Debe / Haber | Mayor | Asiento de mayor |
| 70 / 75 | Debe / Haber | Activo fijo | Alta / baja o abono |

## Clases de documento estándar

| Clase | Texto estándar |
|---|---|
| SA | Documento de cuenta de mayor |
| AB | Documento contable (compensaciones) |
| KR / KG / KZ | Factura / abono / pago de acreedor |
| DR / DG / DZ | Factura / abono / pago de deudor |
| RE | Factura bruta (logística, MIRO) |
| WE / WA | Entrada / salida de mercancías |
| AA | Contabilización de activo fijo |

## Dónde mirar según el error

| Síntoma | Causa típica | Revisar |
|---|---|---|
| Período no abierto (F5 201 y similares) | Período cerrado para esa clase de cuenta | `T001-OPVAR` y `T001B` (OB52) |
| Cuenta no existe o no contabilizable | Cuenta sin crear en la sociedad, bloqueada o de otro plan | `SKA1`/`SKB1` (FS00) |
| Campo obligatorio o no permitido | Grupo de status de campo de la cuenta o de la clave | `SKB1-FSTAG`, OBC4; clave en OB41 |
| Clase de documento no permitida | Clase sin rango de números o tipo de cuenta no admitido | `T003` (OBA7), rangos (FBN1) |
| Error de impuesto | Indicador de impuesto o cuenta de impuesto mal definida | `T007A`, `T030K` (FTXP, OB40) |
| La partida no compensa | Moneda, `ZUONR` o importes que no cuadran; partida bloqueada | ACDOCA (`AUGDT`, `TSL`, `RWCUR`) |
| F110 no paga una partida | Bloqueo (`ZLSPR`), vía de pago (`ZLSCH`) o vencimiento (`NETDT`) | BSEG y ACDOCA; log de la ejecución |
