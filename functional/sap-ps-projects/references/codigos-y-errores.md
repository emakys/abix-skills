# Códigos PS y errores frecuentes

Mensajes y estados estándar verificados en un S/4HANA 2023 (`T100`, `TJ02T`). Los textos dependen del
idioma de inicio de sesión.

## Contenido
- Indicadores del PEP
- Estados frecuentes
- Mensajes frecuentes y dónde mirar

## Indicadores del PEP

| Campo | Significado | Si está vacío |
|---|---|---|
| PLAKZ | Elemento de planificación | No admite planificación de costes |
| BELKZ | Elemento imputable | No admite costes reales: la imputación falla |
| FAKKZ | Elemento de facturación | No admite ingresos ni facturación |

## Estados frecuentes

Por código (`JEST-STAT`): `I0001` creado, `I0002` liberado, `I0045` cerrado técnicamente, `I0046`
cerrado, `I0076` petición de borrado. Un PEP sin `I0002` no admite costes reales.

## Mensajes frecuentes y dónde mirar

| Mensaje | Texto | Revisar |
|---|---|---|
| CJ 021 | El elemento PEP & no existe | Código externo (`POSID`) exacto, incluida la máscara; puede ser de otro proyecto |
| CJ 031 | & &: no se permiten modificaciones | Estado del PEP o del proyecto (`JEST`), perfil de estado |
| BP 601–604 | (… ) presupuesto excedido | Control de disponibilidad: presupuesto (`BPGE`/`BPJA`) contra costes y compromisos; tolerancias del perfil de presupuesto |

Otros casos frecuentes:

| Síntoma | Revisar |
|---|---|
| El PEP no liquida | Regla de liquidación (`COBRB` por `OBJNR`), estado liberado o cerrado técnicamente, receptor válido |
| No se puede imputar al PEP | `PRPS-BELKZ` vacío, estado sin `I0002`, sociedad o área CO distinta |
| Costes del proyecto no aparecen | Filtrar ACDOCA por `PS_PSP_PNR` interno (no por `POSID`) y ledger `0L` |

Para el texto exacto de un mensaje: `SELECT TEXT FROM T100 WHERE SPRSL = '{idioma}' AND ARBGB = '{clase}' AND MSGNR = '{numero}'`.
