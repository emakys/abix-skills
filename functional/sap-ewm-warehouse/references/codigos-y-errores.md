# Códigos EWM y errores frecuentes

Valores estándar verificados en un S/4HANA 2023 (DD07T, `T100`). Los textos dependen del idioma.

## Contenido
- Estado de la tarea de almacén
- Clases de mensajes
- Casos frecuentes y dónde mirar

## Estado de la tarea de almacén (TOSTAT)

| TOSTAT | Estado |
|---|---|
| (vacío) | Pendiente |
| B | En espera |
| C | Confirmada |
| A | Anulada |

## Clases de mensajes

Los mensajes de EWM están en clases con espacio de nombres: `/SCWM/DELIVERY` (entregas),
`/SCWM/SHP_RCV` (expedición y recepción), `/SCWM/RF_EN` (RF), `/SCWM/L3` (tareas), entre otras.
Texto exacto: `SELECT TEXT FROM T100 WHERE SPRSL = '{idioma}' AND ARBGB = '{clase}' AND MSGNR = '{numero}'`.

## Casos frecuentes y dónde mirar

| Síntoma | Revisar |
|---|---|
| No se crea la tarea de almacén | Stock disponible en el tipo de almacén de origen (`/SCWM/AQUA`), bloqueo de la ubicación (`SKZUA`/`SKZUE` en `/SCWM/LAGP`), estrategia de retiro/ubicación del tipo de proceso (`PROCTY`) |
| La tarea queda abierta | `/SCWM/ORDIM_O` con `TOSTAT` vacío o `B`; cola (`QUEUE`) y recurso asignado; orden de almacén (`/SCWM/WHO`) |
| El stock no aparece en la ubicación | Cruzar `/SCWM/AQUA` con `MARA` por `SCM_MATID_GUID16` (no por `MATNR`); tipo de stock (`CAT`) y propietario (`OWNER`) |
| Diferencia entre stock MM y EWM | Stock en tránsito entre almacenes MM/EWM, tareas abiertas, documentos pendientes de traspaso |
