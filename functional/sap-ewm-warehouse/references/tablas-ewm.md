# Tablas EWM

Verificado contra el diccionario de un S/4HANA 2023 con EWM embebido (DD02L/DD03L). En EWM
descentralizado las tablas son las mismas, pero viven en el sistema EWM, no en el ERP. Ante la duda:
`SELECT FIELDNAME FROM DD03L WHERE TABNAME = '…' AND AS4LOCAL = 'A'`.

## Contenido
- Almacén y ubicaciones
- Stock
- Tareas y órdenes de almacén
- Olas y entregas

## Almacén y ubicaciones

| Tabla | Clave | Campos útiles |
|---|---|---|
| /SCWM/T300 / T300T | LGNUM | número de almacén / `LNUMT` (texto, `SPRAS`) |
| /SCWM/LAGP (ubicación) | LGNUM, LGPLA | LGTYP (tipo de almacén), SKZUA/SKZUE (bloqueo de retiro/ubicación), KZLER (vacía) |

## Stock

`/SCWM/AQUA` (quants disponibles): `LGNUM`, `LGTYP`, `LGPLA`, `MATID`, `CHARG`, `CAT` (tipo de stock),
`OWNER`, `ENTITLED`, `HUIDENT` (unidad de manipulación), `QUAN`. Material: `MATID` es binario de 16 y
se cruza con `MARA-SCM_MATID_GUID16`; `/SAPAPO/MATKEY-MATID` es el mismo GUID como texto de 22
(`MARA-SCM_MATID_GUID22`) y no se puede comparar directo con las tablas `/SCWM/`.

## Tareas y órdenes de almacén

| Tabla | Contenido | Campos útiles |
|---|---|---|
| /SCWM/ORDIM_O | Tareas abiertas | LGNUM, TANUM, PROCTY, MATID, CHARG, VLTYP/VLPLA (origen), NLTYP/NLPLA (destino), VSOLM, MEINS, WHO, QUEUE, WAVE, TOSTAT, RDOCCAT/RDOCID (documento de referencia), CREATED_AT |
| /SCWM/ORDIM_C | Tareas confirmadas o anuladas | lo mismo + TAPOS, CONFIRMED_AT |
| /SCWM/WHO | Órdenes de almacén | LGNUM, WHO, TYPE, STATUS, QUEUE, WCR, CREATED_AT |

## Olas y entregas

- Olas: `/SCWM/WAVEHDR` (`LGNUM`, `WAVE`, `WAVE_TYPE`, `STATUS`), posiciones en `/SCWM/WAVEITM`.
- Entregas de entrada `/SCDL/DB_PROCH_I` y de salida `/SCDL/DB_PROCH_O` (`DOCID` interno, `DOCNO`,
  `DOCCAT`, `DOCTYPE`, `STATUS`); posiciones de salida en `/SCDL/DB_PROCI_O`.
