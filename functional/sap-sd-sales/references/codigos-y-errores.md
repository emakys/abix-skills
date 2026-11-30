# Códigos SD y errores frecuentes

Valores de dominio y mensajes estándar verificados en un S/4HANA 2023 (DD07T, T100). Los textos
dependen del idioma de inicio de sesión.

## Contenido
- Tipos de documento (VBTYP)
- Estado de traspaso a contabilidad (RFBSK)
- Mensajes frecuentes y dónde mirar

## Tipos de documento (VBTYP)

| VBTYP | Documento |
|---|---|
| A / B | Petición de oferta / oferta |
| C | Pedido |
| E / G | Plan de entregas / contrato |
| H | Devolución |
| J | Entrega |
| K / L | Solicitud de abono / solicitud de nota de cargo |
| M | Factura |
| N | Anulación de factura |
| O / P | Abono / nota de cargo |
| R | Movimiento de mercancías |

## Estado de traspaso a contabilidad (RFBSK)

| RFBSK | Significado |
|---|---|
| C | Documento contable creado |
| A | Factura bloqueada para traspaso a contabilidad |
| B | Documento contable no creado: error en la determinación de cuentas |
| G | No creado: faltan datos de exportación |
| K | No creado: falta autorización |
| E | Factura cancelada |
| (vacío) | Error en la interfase de contabilidad |

Para B, revisar la determinación de cuentas de ingresos (VKOA) y la clave de cuenta de las
condiciones; después liberar con VFX3.

## Mensajes frecuentes y dónde mirar

| Mensaje | Texto | Revisar |
|---|---|---|
| V1 154 | Aceptación pedido/entrega no permitidos: cliente bloqueado por verificación de crédito | `UKMBP_CMS_SGM` (límite, bloqueo), `VBAK-CMGST`; liberación en UKM_CASE / VKM1 |
| V1 391 | El material &1 no existe en el centro &2 | Vista de ventas o de centro del material (MARC) |
| VF 017 | Documento facturado completamente | `VBAK-FKSAK` / `LIKP-FKSTK` = `C`; flujo en VBFA |
| VF 048 | No se puede determinar el pagador | Interlocutor pagador (`VBPA`, función RG) |
| VL 461 | No puede suministrarse pedido | Bloqueo de entrega (`VBAK-LIFSK`), estado de crédito, repartos (VBEP) |

Para otro mensaje: `SELECT TEXT FROM T100 WHERE SPRSL = '{idioma}' AND ARBGB = '{clase}' AND MSGNR = '{numero}'`.
