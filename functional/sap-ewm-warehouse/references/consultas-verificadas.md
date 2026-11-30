# Consultas EWM verificadas

Para la tool `GetSqlQuery` del servidor MCP `sap-adt` (solo lectura). Cada consulta se ejecutó en un
S/4HANA 2023 con EWM embebido. Reemplazar solo los `{marcadores}`. El SQL libre de ADT usa sintaxis
ABAP SQL: con alias de tabla se escribe `A~CAMPO` (`A.CAMPO` corta la sentencia) y no acepta líneas de
más de 255 caracteres. `{idioma}` = clave de idioma de una letra (`S` español, `E` inglés…).

Cada consulta va en UNA sola línea de 200 caracteres como máximo, contando los valores ya reemplazados: en ECC (SAP_BASIS 7.50) el SQL libre
de ADT une las líneas sin espacio (`FROM DD02L` + `WHERE` → `DD02LWHERE`) y una línea más larga falla;
en S/4HANA el mismo formato funciona.

## Contenido
- Almacenes
- Stock por ubicación
- Tareas abiertas y confirmadas
- Órdenes de almacén y olas

## Almacenes

```sql
SELECT LGNUM, LNUMT FROM /SCWM/T300T WHERE SPRAS = '{idioma}'
```

## Stock por ubicación

```sql
SELECT A~LGTYP, A~LGPLA, A~CHARG, A~CAT, A~OWNER, A~HUIDENT, A~QUAN FROM /SCWM/AQUA AS A INNER JOIN MARA AS M ON M~SCM_MATID_GUID16 = A~MATID WHERE A~LGNUM = '{almacen}' AND M~MATNR = '{material}'
```

Estado de una ubicación:

```sql
SELECT LGPLA, LGTYP, SKZUA, SKZUE, KZLER FROM /SCWM/LAGP WHERE LGNUM = '{almacen}' AND LGPLA = '{ubicacion}'
```

## Tareas abiertas y confirmadas

```sql
SELECT A~TANUM, A~PROCTY, A~VLPLA, A~NLPLA, A~VSOLM, A~WHO, A~TOSTAT FROM /SCWM/ORDIM_O AS A INNER JOIN MARA AS M ON M~SCM_MATID_GUID16 = A~MATID WHERE A~LGNUM = '{almacen}' AND M~MATNR = '{material}'
```

```sql
SELECT A~TANUM, A~TAPOS, A~VLPLA, A~NLPLA, A~TOSTAT FROM /SCWM/ORDIM_C AS A INNER JOIN MARA AS M ON M~SCM_MATID_GUID16 = A~MATID WHERE A~LGNUM = '{almacen}' AND M~MATNR = '{material}'
```

## Órdenes de almacén y olas

```sql
SELECT WHO, TYPE, STATUS, QUEUE, WCR, CREATED_AT FROM /SCWM/WHO WHERE LGNUM = '{almacen}' AND WHO = '{orden_almacen}'
```

```sql
SELECT WAVE, WAVE_TYPE, STATUS FROM /SCWM/WAVEHDR WHERE LGNUM = '{almacen}' AND WAVE = '{ola}'
```
