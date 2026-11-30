---
name: sap-pp-production
# ABIX: descripción propia (español, frases de activación). Conservar al sincronizar con secondsky.
description: >-
  Consultoría funcional SAP PP en S/4HANA: MRP (MRP Live), órdenes previsionales y de fabricación,
  listas de materiales, hojas de ruta, puestos de trabajo, componentes y reservas, notificaciones,
  notificación retroactiva (backflush) y estados de orden, con consultas verificadas contra el
  diccionario real. Se usa para dudas de proceso de producción, customizing o diagnóstico de
  errores PP y para leer datos PP en el sistema. Frases típicas: «el MRP no genera necesidades»,
  «la orden no se libera», «notificación de la operación», «lista de materiales», «componente
  faltante».
module: PP
---

# SAP PP en S/4HANA

## Antes de responder: verifica en el sistema

Con SAP conectado, lo que se afirme sobre datos o customizing se comprueba con la tool `GetSqlQuery`
del servidor MCP `sap-adt`, solo lectura. Nombre completo según el cliente: Claude Code
`mcp__sap-adt__GetSqlQuery`; Codex `mcp__sap_adt__GetSqlQuery`. Ante la duda, el de tu lista de tools.

```
Diagnóstico PP:
- [ ] 0. Identificar el sistema y si usa PP: ¿hay órdenes de fabricación (AUFK-AUTYP = '10')?
- [ ] 1. Mensaje exacto (CO xxx órdenes, RU xxx notificaciones, 61 xxx MRP) y transacción
- [ ] 2. Orden: cabecera (AFKO/AUFK), posición (AFPO), operaciones (AFVC), componentes (RESB), estado (JEST)
- [ ] 3. Datos maestros: material (MARC: MRP), lista de materiales (MAST/STKO/STPO), hoja de ruta (PLKO/PLPO)
- [ ] 4. Contrastar con el sistema antes de afirmar la causa
- [ ] 5. Proponer la corrección por transacción o configuración, nunca tocando tablas
```

Las consultas de `references/consultas-verificadas.md` se probaron en un S/4HANA 2023 y no dependen de
un cliente concreto: reemplaza los `{marcadores}` con los datos del sistema conectado.

## Trampas que hay que respetar

- **Estados por código interno, no por texto**: `JEST-STAT` guarda `I0002` (liberada), `I0045`
  (cerrada técnicamente)… El texto corto de `TJ02T-TXT04` **cambia con el idioma** (`REL` en inglés,
  `LIB.` en español). Un estado vigente tiene `JEST-INACT` vacío.
- **`AFKO` no es solo PP**: guarda también grafos de PS y órdenes de mantenimiento. Filtrar por la
  clase de orden (`AUFK-AUTYP`: 10 fabricación, 30 mantenimiento) o por el prefijo de `OBJNR` (`OR`
  orden, `NP` grafo).
- **Operaciones y componentes se unen por `AUFPL`** (plan de la orden) y por `RSNUM` (reserva), no
  por el número de orden solo.
- **`MARC` se lee a través de un objeto de reemplazo** en S/4HANA: sirve para los datos MRP del
  material (`DISMM`, `DISPO`, `BESKZ`).
- **Nunca modificar tablas PP directamente**: la corrección va por transacción, BAPI o customizing.

## References

- `references/tablas-pp.md` — tablas de órdenes, operaciones, componentes, notificaciones, maestros
  y cómo se relacionan.
- `references/consultas-verificadas.md` — consultas listas para `GetSqlQuery`: orden y su estado,
  operaciones, componentes, notificaciones, lista de materiales, hoja de ruta, órdenes previsionales.
- `references/estados-y-errores.md` — estados de sistema por código y mensajes frecuentes.
