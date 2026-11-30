---
name: sap-qm-quality
# ABIX: descripción propia (español, frases de activación). Conservar al sincronizar con secondsky.
description: >-
  Consultoría funcional SAP QM en S/4HANA: planificación de inspección, lotes de inspección,
  registro de resultados, decisión de empleo, avisos de calidad, catálogos, certificados, gestión
  de lotes de material y evaluación de proveedores, integrado con MM, PP y SD, con consultas
  verificadas contra el diccionario real. Se usa para dudas de proceso de calidad, customizing o
  diagnóstico QM y para leer datos QM en el sistema. Frases típicas: «no se crea el lote de
  inspección», «decisión de empleo», «aviso de calidad», «stock en control de calidad».
module: QM
---

# SAP QM en S/4HANA

## Antes de responder: verifica en el sistema

Con SAP conectado, lo que se afirme sobre datos o customizing se comprueba con la tool `GetSqlQuery`
del servidor MCP `sap-adt`, solo lectura. Nombre completo según el cliente: Claude Code
`mcp__sap-adt__GetSqlQuery`; Codex `mcp__sap_adt__GetSqlQuery`. Ante la duda, el de tu lista de tools.

```
Diagnóstico QM:
- [ ] 0. Identificar si el sistema usa QM: ¿hay lotes (QALS) y tipos de inspección activos por material (QMAT)?
- [ ] 1. Mensaje exacto (QA xxx lotes, QM xxx avisos) y transacción
- [ ] 2. Lote: origen y tipo (QALS), características y resultados (QAMV/QAMR), decisión de empleo (QAVE), estado (JEST)
- [ ] 3. Configuración: tipo de inspección activo para el material y centro (QMAT), plan de inspección (PLMK)
- [ ] 4. Contrastar con el sistema antes de afirmar la causa
- [ ] 5. Proponer la corrección por transacción o configuración, nunca tocando tablas
```

Las consultas de `references/consultas-verificadas.md` se probaron en un S/4HANA 2023 y no dependen de
un cliente concreto: reemplaza los `{marcadores}` con los datos del sistema conectado.

## Trampas que hay que respetar

- **Idioma en QM es `SPRACHE`**, no `SPRAS`: `TQ30T`, `TQ31T`, `TQ15T`, `QPCT`. Usar el idioma del
  usuario, no uno fijo.
- **No se crea el lote** casi siempre porque el tipo de inspección no está activo para el material y
  centro: `QMAT-AKTIV` para el `ART` correspondiente (01 entrada por pedido, 04 entrada de producción,
  03 producción, 89 otros).
- **La decisión de empleo es un código de catálogo**: `QAVE-VCODE` con `VCODEGRP` y catálogo `3`;
  el texto está en `QPCT`.
- **`QMEL` es compartida con PM**: los avisos de calidad son `QMART` Q1/Q2/Q3; M1/M2/M3 son de
  mantenimiento.
- **Estados por código** (`JEST-STAT`, `I…`), nunca por el texto corto: depende del idioma.
- **Nunca modificar tablas QM directamente**: la corrección va por transacción, BAPI o customizing.

## References

- `references/tablas-qm.md` — lote, características, resultados, decisión, avisos, catálogos y
  configuración por material.
- `references/consultas-verificadas.md` — consultas listas para `GetSqlQuery`.
- `references/codigos-y-errores.md` — orígenes, tipos de inspección, catálogos, tipos de aviso y
  mensajes frecuentes.
