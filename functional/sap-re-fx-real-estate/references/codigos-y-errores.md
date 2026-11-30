# Errores RE-FX frecuentes

Mensajes estándar verificados en un S/4HANA 2023 (`T100`, clases `RE…`). Los textos dependen del idioma.

## Contenido
- Mensajes frecuentes y dónde mirar
- Casos frecuentes sin número fijo

## Mensajes frecuentes y dónde mirar

| Mensaje | Texto | Revisar |
|---|---|---|
| RECD 250 | El flujo de caja solicitado contiene posiciones bloqueadas | Posiciones del flujo (`VICDCFPAY`) bloqueadas o ya contabilizadas |
| RECNSCS 018 | Para contabilizar la liquidación se debe activar el contrato | Fecha de activación del contrato (`VICNCN-RECNDACTIV`) |
| RECNSCS 010 | El interlocutor & de la liquidación &/& no está asignado al contrato | Interlocutores del contrato (`VIBPOBJREL`) y su validez |
| RESRSE 004 | El contrato &1 se ha liquidado con liquidación &2 hasta &3 | Informativo: hasta dónde llega la última liquidación |
| RECAEC 052 / 053 | Modificación de estado de flujo de caja efectuada / anulada para el contrato &1 | Cambios de estado del flujo para IFRS 16 |

## Casos frecuentes sin número fijo

| Síntoma | Revisar |
|---|---|
| El flujo de caja no tiene posiciones | Validez de las condiciones (`VICDCOND`), regla de cálculo, contrato activo |
| La contabilización periódica (RERAPP) no contabiliza | Posiciones del flujo vencidas y no bloqueadas; determinación de cuentas del tipo de flujo |
| Importe distinto al esperado | Precio y validez de la condición (`UNITPRICE`, `CONDVALIDFROM`/`TO`), ajustes de renta |
| Diferencias en IFRS 16 | Regla de valoración vigente (`VICERULE`), tasa (`INTERESTRATE`), inicio de consumo y contabilización |

Para el texto exacto de un mensaje: `SELECT TEXT FROM T100 WHERE SPRSL = '{idioma}' AND ARBGB = '{clase}' AND MSGNR = '{numero}'`.
