---
name: sap-pm-maintenance
# ABIX: descripción propia (español, frases de activación). Conservar al sincronizar con secondsky.
description: >-
  Consultoría funcional SAP PM en S/4HANA: equipos, ubicaciones técnicas, avisos y órdenes de
  mantenimiento, planes de mantenimiento preventivo, puntos de medida y documentos de medición,
  hojas de ruta de mantenimiento, costes e imputación, con consultas verificadas contra el
  diccionario real. Se usa para dudas de proceso de mantenimiento, customizing o diagnóstico PM y
  para leer datos PM en el sistema. Frases típicas: «el plan de mantenimiento no genera órdenes»,
  «aviso de avería», «ubicación técnica», «la orden de mantenimiento no liquida».
module: PM
---

# SAP PM en S/4HANA

## Antes de responder: verifica en el sistema

Con SAP conectado, lo que se afirme sobre datos o customizing se comprueba con la tool `GetSqlQuery`
del servidor MCP `sap-adt`, solo lectura. Nombre completo según el cliente: Claude Code
`mcp__sap-adt__GetSqlQuery`; Codex `mcp__sap_adt__GetSqlQuery`. Ante la duda, el de tu lista de tools.

```
Diagnóstico PM:
- [ ] 0. Identificar si el sistema usa PM: ¿hay equipos (EQUI) u órdenes de mantenimiento (AUFK-AUTYP = '30')?
- [ ] 1. Mensaje exacto (IW xxx órdenes y avisos, IP xxx planes, IE xxx equipos) y transacción
- [ ] 2. Objeto técnico: equipo (EQUI/EQUZ) o ubicación técnica (IFLOT), su imputación (ILOA)
- [ ] 3. Documento: aviso (QMEL + QMIH), orden (AUFK + AFIH + AFKO), plan (MPLA/MPOS/MHIS), estado (JEST)
- [ ] 4. Contrastar con el sistema antes de afirmar la causa
- [ ] 5. Proponer la corrección por transacción o configuración, nunca tocando tablas
```

Las consultas de `references/consultas-verificadas.md` se probaron en un S/4HANA 2023 y no dependen de
un cliente concreto: reemplaza los `{marcadores}` con los datos del sistema conectado.

## Trampas que hay que respetar

- **Datos de ubicación e imputación en `ILOA`**: centro de coste, activo fijo, emplazamiento y
  sociedad del equipo, la ubicación técnica y la orden se leen por `ILOAN`, no en `EQUI`.
- **`EQUZ` tiene validez por fechas**: el segmento vigente es el de `DATBI = '99991231'`.
- **La orden PM es una orden genérica**: cabecera común en `AUFK`/`AFKO` y datos PM en `AFIH`
  (equipo, aviso, plan, clase de actividad `ILART`, prioridad). `AUFK-AUTYP = '30'`.
- **`QMEL` es compartida con QM**: los avisos PM son `QMART` M1/M2/M3; los datos PM del aviso
  (avería, equipo) están en `QMIH`.
- **Estados por código** (`JEST-STAT`, `I…`), nunca por el texto corto: depende del idioma.
- **Nunca modificar tablas PM directamente**: la corrección va por transacción, BAPI o customizing.

## References

- `references/tablas-pm.md` — objetos técnicos, avisos, órdenes, planes, mediciones y cómo se unen.
- `references/consultas-verificadas.md` — consultas listas para `GetSqlQuery`.
- `references/codigos-y-errores.md` — tipos de aviso, clases de orden, prioridades y mensajes.
