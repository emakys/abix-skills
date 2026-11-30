---
name: sap-sd-sales
# ABIX: descripción propia (español, frases de activación). Conservar al sincronizar con secondsky.
description: >-
  Consultoría funcional SAP SD en S/4HANA: order-to-cash, pedidos de venta, precios y condiciones
  (PRCD_ELEMENTS), entregas, facturación y traspaso a contabilidad, gestión de crédito FSCM, flujo
  de documentos e interlocutores, con consultas verificadas contra el diccionario real. Se usa
  para dudas de proceso de ventas, customizing o diagnóstico de errores SD y para leer datos SD en
  el sistema. Frases típicas: «el precio no se determina», «la factura no pasa a contabilidad»,
  «bloqueo de crédito», «flujo del pedido», «devolución».
module: SD
---

# SAP SD en S/4HANA

## Antes de responder: verifica en el sistema

Con SAP conectado, lo que se afirme sobre datos o customizing se comprueba con la tool `GetSqlQuery`
del servidor MCP `sap-adt`, solo lectura. Nombre completo según el cliente: Claude Code
`mcp__sap-adt__GetSqlQuery`; Codex `mcp__sap_adt__GetSqlQuery`. Ante la duda, el de tu lista de tools.

```
Diagnóstico SD:
- [ ] 0. Identificar el sistema y si usa SD: ¿existe PRCD_ELEMENTS? (si no, es ECC: KONV y VBUK/VBUP)
- [ ] 1. Mensaje exacto (V1 xxx pedidos, VL xxx entregas, VF xxx facturas) y transacción
- [ ] 2. Documento y su flujo (VBFA): pedido → entrega → factura → documento contable
- [ ] 3. Customizing que gobierna el error (ver references/codigos-y-errores.md)
- [ ] 4. Contrastar con el sistema antes de afirmar la causa
- [ ] 5. Proponer la corrección por transacción o configuración, nunca tocando tablas
```

Las consultas de `references/consultas-verificadas.md` se probaron en un S/4HANA 2023 y no dependen de
un cliente concreto: reemplaza los `{marcadores}` con los datos del sistema conectado. Si devuelven 0
filas, confirmar que la organización de ventas existe y tiene movimientos antes de concluir.

## Trampas de S/4HANA que hay que respetar

- **`VBUK`/`VBUP` existen pero están vacías**: el estado está en el propio documento. Cabecera del
  pedido `VBAK` (`GBSTK` global, `LFSTK` entrega, `ABSTK` rechazo, `CMGST` crédito, `FKSAK`
  facturación), posición `VBAP` (`GBSTA`, `LFSTA`, `ABSTA`, `FKSAA`), entrega `LIKP` (`WBSTK` salida
  de mercancías, `FKSTK` facturación).
- **Condiciones en `PRCD_ELEMENTS`**, no en `KONV` (vacía en S/4). Se une por `KNUMV` del documento.
- **Crédito en FSCM**: límite y bloqueo por segmento en `UKMBP_CMS_SGM` (`CREDIT_LIMIT`, `XBLOCKED`).
  `KNKK` ya no se usa.
- **La factura que no llega a contabilidad** se ve en `VBRK-RFBSK`: `C` creado; `B` error de
  determinación de cuentas; `A` bloqueada para traspaso.
- **Cliente = business partner**: el maestro se mantiene en BP; `KNA1`/`KNVV` siguen siendo las vistas
  de cliente que lee SD.
- **Nunca modificar tablas SD directamente**: la corrección va por transacción, BAPI o customizing.

## References

- `references/tablas-s4-sd.md` — tablas de pedidos, entregas, facturas, flujo, precios y crédito
  con sus campos de estado.
- `references/consultas-verificadas.md` — consultas listas para `GetSqlQuery`: pedido, flujo de
  documentos, condiciones, entrega, factura, crédito.
- `references/codigos-y-errores.md` — tipos de documento (VBTYP), estado de traspaso (RFBSK) y
  mensajes frecuentes.
