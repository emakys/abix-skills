---
name: sap-fi-ca-contract-accounts
# ABIX: descripción propia (español, frases de activación). Conservar al sincronizar con secondsky.
description: >-
  Consultoría funcional SAP FI-CA (Contract Accounts Receivable and Payable, contabilidad de
  contratos) en S/4HANA y ECC: cuentas contrato, documentos y partidas (DFKKKO/DFKKOP),
  operaciones principales y parciales, pagos (lotes, caja, ejecución de pagos), compensación,
  reclamación, bloqueos, devoluciones, planes de pago a plazos, intereses, eventos y traspaso al
  libro mayor, con notas para PSCD/gestión tributaria, IS-U, FI-CA ampliado (FICAx),
  telecomunicaciones y seguros. Consultas verificadas contra el diccionario real. Se usa para
  dudas de proceso, customizing o diagnóstico FI-CA y para leer cuentas contrato o documentos en
  el sistema. Frases típicas: «saldo de la cuenta contrato», «por qué no compensa el lote de
  pagos», «FPL9», «reclamación FPVA», «bloqueo de la cuenta», «operación principal y parcial»,
  «plan de pagos a plazos».
module: FI-CA
---

# SAP FI-CA — contabilidad de contratos

## Antes de responder: verifica en el sistema

Con SAP conectado, lo que se afirme sobre datos o customizing se comprueba con la tool `GetSqlQuery`
del servidor MCP `sap-adt`, solo lectura. Nombre completo según el cliente: Claude Code
`mcp__sap-adt__GetSqlQuery`; Codex `mcp__sap_adt__GetSqlQuery`. Ante la duda, el de tu lista de tools.

```
Diagnóstico FI-CA:
- [ ] 0. Sistema y variante: ¿hay FI-CA? (DD02L: DFKKOP); S/4HANA o ECC; área de aplicación (APPLK del documento: P gestión pública, R suministradora, S FICAx…)
- [ ] 1. Mensaje exacto (clase y número) y transacción (FPL9, FP05, FPY1, FPVA…)
- [ ] 2. Cuenta contrato e interlocutor (FKKVK / FKKVKP) y documento (DFKKKO / DFKKOP)
- [ ] 3. Operación principal/parcial (HVORG/TVORG), estado de compensación (AUGST) y bloqueos (DFKKLOCKS)
- [ ] 4. Customizing o evento que gobierna el caso (references/transacciones-y-procesos.md)
- [ ] 5. Proponer la corrección por transacción o configuración, nunca tocando tablas
```

Las consultas de `references/consultas-verificadas.md` se probaron en un S/4HANA 2023 con FI-CA y no
dependen de un cliente concreto: reemplaza los `{marcadores}` con los datos del sistema conectado.
Para una consulta nueva, revisa antes los campos en `DD03L`.

## Trampas que hay que respetar

- **Tablas enormes:** DFKKOP, DFKKKO y DFKKLOCKS suelen tener cientos de millones de filas. Filtra
  siempre por un campo con índice: en DFKKOP `OPBEL` (clave), `VKONT`, `GPART`, `AUGBL`, `VTREF` o
  `ABWBL`. Nada de `COUNT`, `GROUP BY` ni búsquedas por otros campos sin uno de esos filtros.
- **DFKKLOCKS no tiene índice por interlocutor ni por cuenta:** se lee por su clave, `LOOBJ1` + `LOTYP`.
  `LOOBJ1` es la clave del objeto bloqueado: bloqueo de datos de cuenta por interlocutor (`LOTYP = '06'`) = cuenta contrato
  (12) + interlocutor (10); bloqueo de partida (`LOTYP = '02'`) = documento + posición.
- **Partida abierta o compensada:** `AUGST` vacío = abierta, `'9'` = compensada (con `AUGDT`, `AUGBL`,
  `AUGRD`). Una partida con `STAKZ` informado es **estadística** (solicitud de pago, plan de pagos,
  corresponsabilidad…): no suma al saldo contable. `BETRH` = importe en moneda local, con signo.
- **La clave de una posición son cuatro campos:** `OPBEL` + `OPUPW` (repetición) + `OPUPK` (posición) +
  `OPUPZ` (subposición). La cuota de un plan de pagos o una partida dividida aparece como otra `OPUPW`/`OPUPZ`.
- **Las cuentas de mayor salen de la operación:** `HVORG`/`TVORG` + área de contabilización
  (`TFK033D`) determinan `HKONT`. Los textos de operaciones van con `APPLK` y el idioma (`TFKHVOT`, `TFKTVOT`).
- **Plan de pagos a plazos sin tabla de cabecera:** las partidas originales quedan en DFKKOP con
  `ABWTP = 'R'` y `ABWBL` = número del plan (`ABWBL` tiene índice); las cuotas son partidas estadísticas
  (`STAKZ = 'R'`). No existen tablas `DFKKINSPL*`; `DFKKRAPT` es el historial de compensación y
  `DFKKIP_*` la especificación de pago, no el plan.
- **Reclamaciones por ejecución:** `FKKMAKO` no tiene índice por interlocutor; se lee con la ejecución
  (`LAUFD` + `LAUFI`). El nivel actual de reclamación de una partida está en `DFKKOP-MAHNV`.
- **Campos `ZZ` y tablas `Z`** de un cliente no son estándar: no los generalices a otro sistema.
- **ECC:** las tablas FI-CA son las mismas; en S/4HANA el interlocutor es siempre el business partner
  y el traspaso al libro mayor (`FPG1`) termina en ACDOCA (skill sap-fi-accounting).
- **Nunca modificar tablas FI-CA directamente:** la corrección va por transacción (FP06 compensar,
  FP07 anular compensación, FP08 anular documento), BAPI o customizing.

## Industrias (misma base, distinto `APPLK`)

| APPLK | Variante | Qué cambia |
|---|---|---|
| `P` | Gestión pública (PSCD, gestión tributaria TRM) | `DFKKOP-VTREF` = objeto contrato (`DPSOB`); formularios tributarios y estrategias de cobro con BRF+ (skill sap-brfplus) |
| `R` | Suministros (IS-U) | `VTREF` = contrato IS-U (`EVER`, con instalación y cuenta contrato); facturas desde la facturación IS-U (`ERCH`/`ERDK`) |
| `S` / `C` | FI-CA ampliado / facturación convergente (BRIM) | Partidas facturables → documento de facturación (`DFKKINVDOC_H`, `DFKKKO-INVDOCNO`) |
| `T`, `V`, `M` | Telecomunicaciones, seguros, medios | Mismo núcleo; confirmar en el sistema qué guarda `VTREF` |

Detalle, tablas y consultas por industria: `references/industrias.md`.

## References

- `references/tablas-y-campos.md` — tablas FI-CA con su clave e índices, valores de AUGST/STAKZ/APPLK,
  bloqueos (LOOBJ1, LOTYP, PROID) y tablas de textos.
- `references/consultas-verificadas.md` — consultas listas para `GetSqlQuery`: cuenta contrato,
  documento, partidas abiertas, compensación, bloqueos, reclamación, lotes, operaciones, eventos.
- `references/industrias.md` — PSCD/gestión tributaria, IS-U, FI-CA ampliado y facturación convergente,
  telecomunicaciones y seguros: qué guarda `VTREF`, tablas propias y consultas.
- `references/transacciones-y-procesos.md` — transacciones del ciclo FI-CA, procesos (pago, compensación,
  reclamación, devoluciones, planes de pago, intereses, eventos, traspaso al mayor) y dónde mirar ante errores.
