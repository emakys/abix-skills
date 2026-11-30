# Estados de sistema y errores PP

Estados y mensajes estándar verificados en un S/4HANA 2023 (`TJ02T`, `T100`). Los mismos estados los
usan órdenes de mantenimiento (PM) y proyectos (PS).

## Contenido
- Estados de sistema por código
- Mensajes frecuentes y dónde mirar

## Estados de sistema por código

Consultar y razonar siempre con el código (`JEST-STAT`): el texto corto depende del idioma.

| Código | Español (TXT04) | Inglés (TXT04) | Significado |
|---|---|---|---|
| I0001 | CRTD | CRTD | Creado |
| I0002 | LIB. | REL | Liberado |
| I0010 | NOTP | PCNF | Notificado parcialmente |
| I0009 | NOTI | CNF | Notificado |
| I0012 | ENTR | DLV | Entregado |
| I0045 | CTEC | TECO | Cerrado técnicamente |
| I0046 | CERR | CLSD | Cerrado |
| I0076 | PTBO | DLFL | Petición de borrado |
| I0013 | INBO | DLT | Indicador de borrado |

## Mensajes frecuentes y dónde mirar

| Mensaje | Texto | Revisar |
|---|---|---|
| CO 076 | No se han actualizado los datos de contabilidad del material & | Vista de contabilidad del material (MBEW) en el centro |
| CO 469 | La orden & ya la está tratando & | Bloqueo por otro usuario (SM12); reintentar cuando se libere |

Otros casos frecuentes, sin número fijo de mensaje:

| Síntoma | Revisar |
|---|---|
| La orden no se puede liberar | Estado (`JEST`), disponibilidad de componentes (`RESB`), perfil de estado del tipo de orden |
| El MRP no crea órdenes previsionales | `MARC-DISMM` (característica de planificación), `MARC-BESKZ` (clase de aprovisionamiento), MRP activo en el centro |
| Componente no se retira en la notificación | `RESB-RGEKZ` (retroactiva) y almacén de retiro (`RESB-LGORT`) |
| La notificación no actualiza cantidades | `AFRU-STOKZ` (anulada), clave de control de la operación (`AFVC-STEUS`) |

Para el texto exacto de un mensaje: `SELECT TEXT FROM T100 WHERE SPRSL = '{idioma}' AND ARBGB = '{clase}' AND MSGNR = '{numero}'`.
