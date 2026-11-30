# Códigos PM y errores frecuentes

Valores estándar verificados en un S/4HANA 2023 (`TQ80_T`, DD07T, `T100`). Los textos dependen del
idioma; cada sistema puede definir tipos propios: leerlos de las tablas de texto indicadas.

## Contenido
- Tipos de aviso y clases de orden
- Prioridades y clases de actividad
- Mensajes frecuentes y dónde mirar

## Tipos de aviso y clases de orden

- Avisos PM (`QMART`): M1 solicitud de mantenimiento, M2 aviso de avería, M3 aviso de actividad.
  Texto en `TQ80_T` (`QMARTX`).
- Orden de mantenimiento: `AUFK-AUTYP = '30'` (orden de servicio y mantenimiento). El tipo de orden
  (`AUART`) es customizing; texto en `T003P`.

## Prioridades y clases de actividad

- Prioridad (`AFIH-PRIOK`) dentro de un tipo de prioridad: `SELECT ARTPR, PRIOK, PRIOKX FROM T356_T WHERE SPRAS = '{idioma}'`.
- Clase de actividad de mantenimiento (`ILART`): `SELECT ILART, ILATX FROM T353I_T WHERE SPRAS = '{idioma}'`.

## Mensajes frecuentes y dónde mirar

| Mensaje | Texto | Revisar |
|---|---|---|
| IP 134 | El plan de mantenimiento preventivo & tiene el status: inactivo | Estado del plan (`JEST` por `MPLA-OBJNR`); reactivarlo |
| IP 141 | Ha surgido un error al tratar plan de mantenimiento preventivo | Log de la programación (IP10/IP30) y datos de la posición (`MPOS`) |
| IW 108 | La clase de coste &1 en la sociedad &2 no es válida | Clase de coste de la valoración de la orden (`CSKB`) y su validez |

Otros casos frecuentes:

| Síntoma | Revisar |
|---|---|
| El plan no genera órdenes | `MHIS` (llamadas planificadas, fechas `NPLDA`), estrategia y ciclo, horizonte de apertura; IP30 programado |
| La orden de mantenimiento no liquida | Regla de liquidación (`COBRB` por `AUFK-OBJNR`), imputación en `ILOA` (centro de coste, activo) |
| Equipo con centro de coste equivocado | `ILOA` del segmento vigente de `EQUZ` (`DATBI = '99991231'`) |

Para el texto exacto de un mensaje: `SELECT TEXT FROM T100 WHERE SPRSL = '{idioma}' AND ARBGB = '{clase}' AND MSGNR = '{numero}'`.
