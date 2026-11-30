---
name: sap-ewm-warehouse
# ABIX: descripción propia (español, frases de activación). Conservar al sincronizar con secondsky.
description: >-
  Consultoría funcional SAP EWM (embebido en S/4HANA): estructura del almacén y ubicaciones, stock
  por ubicación (quants), tareas y órdenes de almacén, olas, entregas de entrada y salida, colas y
  RF, estrategias de ubicación y retiro, inventario físico, con consultas verificadas contra el
  diccionario real. Se usa para dudas de proceso de almacén, customizing o diagnóstico EWM y para
  leer datos EWM en el sistema. Frases típicas: «la tarea de almacén no se crea», «stock en la
  ubicación», «ola de picking», «tareas abiertas», «estrategia de ubicación».
module: EWM
---

# SAP EWM en S/4HANA

## Antes de responder: verifica en el sistema

Con SAP conectado, lo que se afirme sobre datos o customizing se comprueba con la tool `GetSqlQuery`
del servidor MCP `sap-adt`, solo lectura. Nombre completo según el cliente: Claude Code
`mcp__sap-adt__GetSqlQuery`; Codex `mcp__sap_adt__GetSqlQuery`. Ante la duda, el de tu lista de tools.

```
Diagnóstico EWM:
- [ ] 0. Identificar si el sistema usa EWM: números de almacén en /SCWM/T300 y tareas en /SCWM/ORDIM_O o _C
- [ ] 1. Mensaje exacto (clases /SCWM/…) y transacción o app (/SCWM/MON, /SCWM/PRDI, /SCWM/PRDO)
- [ ] 2. Cruzar el material por su GUID: MARA-SCM_MATID_GUID16 = MATID de las tablas /SCWM/
- [ ] 3. Tareas (ORDIM_O abiertas, ORDIM_C confirmadas), stock por ubicación (AQUA), ubicación (LAGP)
- [ ] 4. Contrastar con el sistema antes de afirmar la causa
- [ ] 5. Proponer la corrección por transacción o configuración, nunca tocando tablas
```

Las consultas de `references/consultas-verificadas.md` se probaron en un S/4HANA 2023 y no dependen de
un cliente concreto: reemplaza los `{marcadores}` con los datos del sistema conectado.

## Trampas que hay que respetar

- **El material es un GUID**: en las tablas `/SCWM/…` el producto es `MATID` (binario de 16), no
  `MATNR`. Cruzar con `MARA-SCM_MATID_GUID16` (mismo formato). `/SAPAPO/MATKEY` también lo tiene, pero
  como texto de 22 (`CHAR22`): pasar ese valor a una tabla `/SCWM/` falla por tipo.
- **Tareas abiertas y confirmadas en tablas distintas**: `/SCWM/ORDIM_O` (abiertas) y `/SCWM/ORDIM_C`
  (confirmadas o anuladas). Estado `TOSTAT`: vacío pendiente, `B` en espera, `C` confirmada, `A`
  anulada.
- **Stock por ubicación en `/SCWM/AQUA`** (quants); el stock por almacén MM (`MARD`) no muestra la
  ubicación EWM.
- **Entregas EWM no son las de SD**: cabeceras en `/SCDL/DB_PROCH_I` (entrada) y `/SCDL/DB_PROCH_O`
  (salida), con `DOCID` interno y `DOCNO` visible.
- **Nombres con espacio de nombres**: el SQL libre de ADT los acepta tal cual (`FROM /SCWM/AQUA`).
- **Nunca modificar tablas EWM directamente**: la corrección va por el monitor, la app o customizing.

## References

- `references/tablas-ewm.md` — almacén, ubicaciones, stock, tareas, órdenes, olas y entregas.
- `references/consultas-verificadas.md` — consultas listas para `GetSqlQuery`.
- `references/codigos-y-errores.md` — estados, clases de mensajes y diagnóstico de casos frecuentes.
