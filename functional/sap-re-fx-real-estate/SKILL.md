---
name: sap-re-fx-real-estate
# ABIX: descripción propia (español, frases de activación). Conservar al sincronizar con secondsky.
description: >-
  Consultoría funcional SAP RE-FX (Flexible Real Estate) en S/4HANA: unidades económicas,
  terrenos, edificios, objetos de alquiler, contratos de arrendamiento (cedidos y tomados),
  condiciones y ajuste de renta, flujo de caja, contabilización periódica, liquidación de gastos
  comunes, IFRS 16 y contabilización de arrendamientos, interlocutores, con consultas verificadas
  contra el diccionario real. Se usa para dudas de proceso, customizing o diagnóstico de bienes
  raíces y para leer datos RE-FX en el sistema. Frases típicas: «contrato de arrendamiento»,
  «flujo de caja del contrato», «ajuste de renta», «IFRS 16», «liquidación de gastos comunes».
module: REFX
---

# SAP RE-FX en S/4HANA

## Antes de responder: verifica en el sistema

Con SAP conectado, lo que se afirme sobre datos o customizing se comprueba con la tool `GetSqlQuery`
del servidor MCP `sap-adt`, solo lectura. Nombre completo según el cliente: Claude Code
`mcp__sap-adt__GetSqlQuery`; Codex `mcp__sap_adt__GetSqlQuery`. Ante la duda, el de tu lista de tools.

```
Diagnóstico RE-FX:
- [ ] 0. Identificar si la sociedad usa RE-FX: ¿hay contratos (VICNCN) u objetos (VIBDBE) para esa sociedad?
- [ ] 1. Mensaje exacto (clases RE…: RECD flujo de caja, RECN contratos, RECNSCS/RESRSE liquidación) y transacción
- [ ] 2. Traducir el número que da el usuario (RECNNR, SWENR…) a la clave interna INTRENO (VICAINTRENO)
- [ ] 3. Contrato, condiciones (VICDCOND), flujo de caja (VICDCFPAY), interlocutores (VIBPOBJREL)
- [ ] 4. Contrastar con el sistema antes de afirmar la causa
- [ ] 5. Proponer la corrección por transacción o configuración, nunca tocando tablas
```

Las consultas de `references/consultas-verificadas.md` se probaron en un S/4HANA 2023 y no dependen de
un cliente concreto: reemplaza los `{marcadores}` con los datos del sistema conectado.

## Trampas que hay que respetar

- **Dos claves para el mismo objeto**: el usuario ve el número externo (contrato `RECNNR`, unidad
  económica `SWENR`, objeto de alquiler `SMENR`, siempre con la sociedad `BUKRS`); las condiciones,
  el flujo de caja y la liquidación usan la clave interna **`INTRENO`**. `VICAINTRENO` traduce de uno
  a otro para cualquier tipo de objeto.
- **El flujo de caja no lleva el tipo de condición**: `VICDCFPAY` se une a la condición por `CONDGUID`
  (y `INTRENO`); el tipo, el precio y la validez están en `VICDCOND`.
- **Importes del flujo**: `LCNETAMOUNT`/`LCGROSSAMOUNT` en moneda local, `BNWHR`/`BBWHR` en la moneda
  de la condición (`CONDCURR`); vencimiento `DFAELL`.
- **Contabilización de arrendamientos (IFRS 16)**: reglas de valoración en `VICERULE` por `INTRENO`.
- **Clase de contrato**: `VICNCN-RECNTYPE`; textos en `TIV2F` (`SMVART`, `XMBEZ`).
- **Nunca modificar tablas RE-FX directamente**: la corrección va por transacción (RECN, RERAPP,
  REISCDCF…), BAPI o customizing.

## References

- `references/tablas-refx.md` — objetos, contratos, condiciones, flujo de caja, interlocutores y cómo
  se unen por `INTRENO`.
- `references/consultas-verificadas.md` — consultas listas para `GetSqlQuery`.
- `references/codigos-y-errores.md` — mensajes frecuentes y dónde mirar.
