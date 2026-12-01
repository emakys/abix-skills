# Transacciones y procesos FI-CA

Transacciones con su texto en un S/4HANA 2023 (en ECC son las mismas). Antes de nombrar una que no
esté acá, confírmala: `SELECT TCODE, TTEXT FROM TSTCT WHERE SPRSL = '{idioma}' AND TCODE = '{transaccion}'`.

## Contenido
- Transacciones por proceso
- Ciclo de una partida
- Pagos entrantes y compensación
- Ejecución de pagos
- Reclamación y cobro
- Devoluciones
- Planes de pago a plazos e intereses
- Eventos y BRF+
- Traspaso al libro mayor
- Dónde mirar ante un error

## Transacciones por proceso

| Proceso | Transacciones |
|---|---|
| Cuenta contrato | `CAA1` crear · `CAA2` modificar · `CAA3` visualizar · `FPP1`/`FPP2`/`FPP3` parte contratante |
| Saldo y documentos | `FPL9` saldo de cuenta · `FPE1` contabilizar · `FPE2` modificar · `FPE3` visualizar documento |
| Pagos entrantes | `FP05` lote de pagos · `FPCJ` libro de caja · `FPCD` pago en efectivo · `FP09` lote de devoluciones |
| Compensación | `FP06` actualización de cuentas · `FPMA` compensación automática · `FP07` anular compensación · `FP08` anular documento · `FP04` cancelar |
| Ejecución de pagos | `FPY1` ejecución de pago / nota de cargo |
| Reclamación y cobro | `FPVA` propuesta de reclamación · `FPVB` actividades de reclamación · `FP03` posiciones de cobro · `FP03E` liberar para el cobro · `FPCCT`/`FPCCU` estrategias de cobro |
| Planes de pago e intereses | `FPR1`/`FPR2`/`FPR3` plan de pago a plazos · `FPRD` imprimir · `FPINTM1` cálculo de intereses · `FPI1` contabilizar intereses |
| Bloqueos | `FPLKDEL` borrar bloqueos en masa |
| Correspondencia | `FPCOPARA` imprimir correspondencia |
| Mayor y reporting | `FPG1` transferir al libro mayor · `FPT1` verificar registros de totales · `FPO1`/`FPO4` partidas abiertas a fecha clave · `FPBW` extraer partidas abiertas |
| Customizing de eventos | `FQEVENTS` eventos |

## Ciclo de una partida

1. Se crea un documento (`DFKKKO` + `DFKKOP`): factura de la industria, `FPE1` manual, intereses,
   tasa… Cada posición lleva operación principal/parcial (`HVORG`/`TVORG`), cuenta contrato,
   interlocutor y vencimiento (`FAEDN`).
2. Queda **abierta** (`AUGST` vacío) hasta que un pago, abono o compensación la cierra (`AUGST = '9'`,
   con `AUGBL`, `AUGDT`, `AUGRD`).
3. Si vence sin pagar, la reclamación (`FPVA`/`FPVB`) le sube el nivel (`MAHNV` en la partida) y
   puede liberarla al cobro externo (`FP03E`).
4. Un plan de pagos (`FPR1`) la reemplaza por cuotas (`ABWTP = 'R'` en la original).
5. `FPG1` traspasa los totales al libro mayor.

## Pagos entrantes y compensación

- **Lote de pagos (`FP05`):** cada posición busca las partidas por los criterios `SELT1`/`SELW1`
  (cuenta, documento, referencia…). Lo que no se puede asignar queda **en aclaración** (`XKLAE`):
  revisar el criterio, la partida (¿ya compensada? ¿bloqueada para compensar, `PROID` de
  compensación?) y el importe.
- **Compensación automática (`FPMA`) y manual (`FP06`):** las reglas de orden y agrupación salen del
  customizing de variantes de compensación. Una partida bloqueada (`DFKKLOCKS`) o estadística no compensa.
- **Anular:** `FP07` revierte la compensación (las partidas vuelven a abiertas); `FP08` anula el
  documento (queda `STBEL` en la cabecera).

## Ejecución de pagos

`FPY1` paga créditos y cobra por débito directo según la vía de pago de la cuenta contrato
(`EZAWE` entrante, `AZAWE` saliente en `FKKVKP`). Si una partida no entra: vía de pago, banco del
interlocutor, bloqueo de pago (`PROID` de pago en `DFKKLOCKS`) o vencimiento.

## Reclamación y cobro

- `FPVA` genera la propuesta y `FPVB` ejecuta las actividades (cartas, tasas, bloqueos). El
  procedimiento de reclamación sale de la cuenta (`FKKVKP-MAHNV`); los avisos quedan en `FKKMAKO`
  (por ejecución `LAUFD` + `LAUFI`) y `FKKMAZE`.
- Una partida no se reclama si: tiene bloqueo de reclamación (`PROID` de reclamar en `DFKKLOCKS`),
  es estadística, no venció o está en un plan de pagos.
- En gestión pública (PSCD) las **estrategias de cobro** pueden resolverse con BRF+ (`TFK047X`, `FPCCT`/`FPCCU`).

## Devoluciones

`FP09` registra el lote de devoluciones (`DFKKRK`/`DFKKRP`): por cada pago devuelto reabre las
partidas, puede cobrar tasas y aplicar las actividades del motivo de devolución (`RLGRD`).

## Planes de pago a plazos e intereses

- `FPR1` crea el plan: las partidas originales quedan con `ABWTP = 'R'` y `ABWBL` = número del plan; las
  cuotas son partidas estadísticas (`STAKZ = 'R'`). Si el plan se desactiva, las originales vuelven.
- Intereses: `FPINTM1` (masivo) o `FPI1`; el historial de cálculo queda en `DFKKIA`.

## Eventos y BRF+

- FI-CA se amplía por **eventos** (`FQEVENTS`): cada evento (`FBEVE`) tiene un módulo estándar
  (`TFKFBS`) y puede tener módulos del cliente (`TFKFBC`). Ante un comportamiento "raro", revisar los
  módulos del cliente del evento correspondiente antes que el estándar.
- Eventos que admiten función BRF+: `TFKFBM` con `XBRFGEN = 'X'`. Puntos de BRF+ en FI-CA y PSCD: skill
  sap-brfplus (reference de BRF+ en S/4HANA, sección FI-CA).

## Traspaso al libro mayor

`FPG1` traspasa los totales FI-CA al libro mayor por cuenta. En S/4HANA termina en ACDOCA (skill
sap-fi-accounting); las cuentas salen de la operación y el área de contabilización (`TFK033D`).
`FPT1` verifica los registros de totales.

## Dónde mirar ante un error

| Síntoma | Dónde mirar |
|---|---|
| Mensaje con clase y número | `ReadMessageClassMessage` (clase, número) para el texto exacto |
| Partida que no compensa | `AUGST`, `STAKZ`, bloqueos (`DFKKLOCKS` con `LOOBJ1` de la partida o de la cuenta), variante de compensación |
| Pago en aclaración en el lote | `DFKKZP` (`SELT1`/`SELW1`, `XKLAE`), partida destino |
| Cuenta de mayor equivocada | Operación (`HVORG`/`TVORG`) y `TFK033D` del área de contabilización |
| La partida no se reclama o no se paga | Bloqueos por proceso (`PROID`), procedimiento de reclamación o vía de pago de `FKKVKP` |
| Comportamiento propio del cliente | Módulos de cliente por evento (`TFKFBC`) y estrategias BRF+ (`TFK047X`) |
