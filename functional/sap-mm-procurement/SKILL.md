---
name: sap-mm-procurement
# ABIX: descripción propia (español, frases de activación). Conservar al sincronizar con secondsky.
description: >-
  Consultoría funcional SAP MM en S/4HANA: compras (solicitudes de pedido, pedidos, contratos),
  gestión de inventario sobre MATDOC (movimientos de mercancía, stock), verificación de facturas
  (MIRO), estrategias de liberación y valoración de materiales, con consultas verificadas contra
  el diccionario real. Se usa para dudas de proceso P2P, customizing o diagnóstico de errores MM y
  para leer datos MM en el sistema. Frases típicas: «la entrada de mercancía da error»,
  «estrategia de liberación del pedido», «MIRO no cuadra», «clase de movimiento», «stock del
  material».
module: MM
---

# SAP MM en S/4HANA

## Antes de responder: verifica en el sistema

Con SAP conectado, lo que se afirme sobre datos o customizing se comprueba con la tool `GetSqlQuery`
del servidor MCP `sap-adt`, solo lectura. Nombre completo según el cliente: Claude Code
`mcp__sap-adt__GetSqlQuery`; Codex `mcp__sap_adt__GetSqlQuery`. Ante la duda, el de tu lista de tools.

```
Diagnóstico MM:
- [ ] 0. Identificar el sistema: ¿existe MATDOC? (DD02L). Si no, es ECC: documentos en MKPF/MSEG
- [ ] 1. Mensaje exacto (M7 xxx inventario, M8 xxx facturas, ME/06 xxx compras) y transacción
- [ ] 2. Documento afectado: pedido (EKKO/EKPO/EKBE), documento de material (MATDOC), factura (RBKP/RSEG)
- [ ] 3. Customizing que gobierna el error (ver references/codigos-y-errores.md)
- [ ] 4. Contrastar con el sistema antes de afirmar la causa
- [ ] 5. Proponer la corrección por transacción o configuración, nunca tocando tablas
```

Las consultas de `references/consultas-verificadas.md` se probaron en un S/4HANA 2023 y no dependen de
un cliente concreto: reemplaza los `{marcadores}` con los datos del sistema conectado. Para una
consulta nueva, revisa antes los campos en `DD03L`.

## Trampas de S/4HANA que hay que respetar

- **El documento de material es `MATDOC`**. `MKPF`, `MSEG`, `MARD`, `MCHB`, `MARC` y `MBEW` siguen
  existiendo pero se leen a través de objetos de reemplazo (`NSDM_V_*`, `MBVMBEW`) calculados sobre
  MATDOC: sirven para leer stock y valoración, no para buscar el movimiento original.
- **Anulaciones en MATDOC**: `CANCELLED = 'X'` y el documento que anula en `SMBLN`.
- **Historial del pedido (`EKBE-VGABE`)**: 1 entrada de mercancías, 2 recepción de factura, 9 hoja de
  entrada de servicios. Es la fuente para saber qué se recibió y qué se facturó.
- **Tipo de posición**: usar el código interno `PSTYP` (0 normal, 2 consignación, 3 subcontratación,
  7 traslado, 9 servicio). La letra que ve el usuario (`EPSTP`) **depende del idioma**.
- **Estado de la factura (`RBKP-RBSTAT`)**: 5 contabilizada, A/B entrada preliminar, 3 errónea.
- **Proveedor = business partner** en S/4HANA: el maestro se mantiene en BP; `LFA1` sigue siendo la
  vista de proveedor que leen compras y FI.
- **Nunca modificar tablas MM directamente**: la corrección va por transacción, BAPI o customizing.

## References

- `references/tablas-s4-mm.md` — qué es tabla y qué es objeto de reemplazo, campos clave de MATDOC,
  pedidos, solicitudes, facturas, stock y valoración.
- `references/consultas-verificadas.md` — consultas listas para `GetSqlQuery`: pedido e historial,
  solicitud de pedido, movimientos, stock, valoración, factura, períodos MM.
- `references/codigos-y-errores.md` — códigos (VGABE, RBSTAT, PSTYP, KNTTP) y mensajes frecuentes.
