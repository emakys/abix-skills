---
name: sap-ps-projects
# ABIX: descripción propia (español, frases de activación). Conservar al sincronizar con secondsky.
description: >-
  Consultoría funcional SAP PS en S/4HANA: definiciones de proyecto, estructuras PEP (WBS), grafos
  y actividades, hitos, fechas, presupuesto y control de disponibilidad, costes reales,
  liquidación y estados, integrado con CO, MM, SD y FI, con consultas verificadas contra el
  diccionario real. Se usa para dudas de proceso de proyectos, customizing o diagnóstico PS y para
  leer datos PS en el sistema. Frases típicas: «el PEP no liquida», «presupuesto excedido»,
  «costes reales del proyecto», «estructura del proyecto», «el PEP no existe».
module: PS
---

# SAP PS en S/4HANA

## Antes de responder: verifica en el sistema

Con SAP conectado, lo que se afirme sobre datos o customizing se comprueba con la tool `GetSqlQuery`
del servidor MCP `sap-adt`, solo lectura. Nombre completo según el cliente: Claude Code
`mcp__sap-adt__GetSqlQuery`; Codex `mcp__sap_adt__GetSqlQuery`. Ante la duda, el de tu lista de tools.

```
Diagnóstico PS:
- [ ] 0. Identificar si el sistema usa PS (PROJ/PRPS) y si es S/4 (ACDOCA) o ECC (COEP/COSP)
- [ ] 1. Mensaje exacto (CJ xxx estructura, BP xxx presupuesto, KD/KO xxx liquidación) y transacción
- [ ] 2. Traducir el PEP que da el usuario (POSID) a su número interno (PSPNR) y su OBJNR
- [ ] 3. Proyecto, PEP, estado (JEST), costes reales (ACDOCA) y regla de liquidación (COBRB)
- [ ] 4. Contrastar con el sistema antes de afirmar la causa
- [ ] 5. Proponer la corrección por transacción o configuración, nunca tocando tablas
```

Las consultas de `references/consultas-verificadas.md` se probaron en un S/4HANA 2023 y no dependen de
un cliente concreto: reemplaza los `{marcadores}` con los datos del sistema conectado.

## Trampas que hay que respetar

- **Dos números para el mismo PEP**: `POSID` es el código que ve el usuario (por ejemplo
  `PM0126010832020017711`); `PSPNR` es el interno de 8 posiciones (`00007658`) que usan ACDOCA
  (`PS_PSP_PNR`), COBRB y la jerarquía. El objeto CO es `PR` + `PSPNR`. Igual para el proyecto:
  `PSPID` externo, `PSPNR` interno en `PROJ`.
- **El PEP pertenece al proyecto por `PRPS-PSPHI`** (= `PROJ-PSPNR`); la jerarquía está en `PRHI`
  (`UP`, `DOWN`, `LEFT`, `RIGHT`) y el nivel en `PRPS-STUFE`.
- **Indicadores del PEP**: `PLAKZ` elemento de planificación, `BELKZ` imputable, `FAKKZ` de
  facturación. Imputar a un PEP con `BELKZ` vacío falla.
- **Presupuesto**: `BPGE` (total) y `BPJA` (anual) por `OBJNR`. Un sistema puede no usar el
  presupuesto de PS (tablas vacías) y controlar fondos en otro componente.
- **Estados por código** (`JEST-STAT`, `I…`), nunca por el texto corto: depende del idioma.
- **Nunca modificar tablas PS directamente**: la corrección va por transacción, BAPI o customizing.

## References

- `references/tablas-ps.md` — proyecto, PEP, jerarquía, fechas, presupuesto, hitos y cómo se unen.
- `references/consultas-verificadas.md` — consultas listas para `GetSqlQuery`.
- `references/codigos-y-errores.md` — indicadores, estados y mensajes frecuentes.
