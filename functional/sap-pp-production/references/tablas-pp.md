# Tablas PP

Verificado contra el diccionario de un S/4HANA 2023 (DD02L/DD03L); las tablas de PP son las mismas en
ECC. Ante la duda: `SELECT FIELDNAME FROM DD03L WHERE TABNAME = '…' AND AS4LOCAL = 'A'`.

## Contenido
- Orden de fabricación
- Notificaciones
- Datos maestros
- Planificación (MRP)
- Cómo se relacionan

## Orden de fabricación

| Tabla | Clave | Campos útiles |
|---|---|---|
| AUFK | AUFNR | AUART, AUTYP (10 = fabricación), WERKS, OBJNR |
| AFKO (cabecera) | AUFNR | PLNBEZ (material), GAMNG/GMEIN (cantidad), GSTRP/GLTRP (fechas), DISPO, PLNTY/PLNNR/PLNAL (hoja de ruta), STLNR/STLAL (lista de materiales), AUFPL, RSNUM |
| AFPO (posición) | AUFNR, POSNR | MATNR, PWERK, PSMNG (cantidad), WEMNG (recibida), LGORT, XLOEK |
| AFVC (operaciones) | AUFPL, APLZL | VORNR, ARBID (puesto de trabajo), STEUS (clave de control), LTXA1, OBJNR |
| AFVV (cantidades de operación) | AUFPL, APLZL | MGVRG (prevista), LMNGA (buena notificada), XMNGA (rechazo) |
| RESB (componentes) | RSNUM, RSPOS | MATNR, WERKS, LGORT, BDMNG (necesaria), ENMNG (retirada), MEINS, RGEKZ (retroactiva), KZEAR (retiro final), XLOEK |
| JEST (estado) | OBJNR, STAT | INACT (vacío = vigente) |

## Notificaciones

`AFRU`: `RUECK`/`RMZHL` (notificación y contador), `AUFNR`, `VORNR`, `ARBID`, `LMNGA`, `XMNGA`, `BUDAT`,
`STOKZ` (anulada), `STZHL` (contador de la anulada).

## Datos maestros

| Tabla | Clave | Campos útiles |
|---|---|---|
| MAST (material → lista) | MATNR, WERKS, STLAN | STLNR, STLAL |
| STKO (cabecera lista) | STLTY, STLNR, STLAL | DATUV, BMENG (cantidad base), STLST (estado) |
| STPO (posición lista) | STLTY, STLNR, STLKN | IDNRK (componente), MENGE, MEINS, POSTP, DATUV |
| PLKO (hoja de ruta) | PLNTY, PLNNR, PLNAL | KTEXT, DATUV, STATU, VERWE, WERKS |
| PLPO (operación de hoja de ruta) | PLNTY, PLNNR, PLNKN | VORNR, ARBID, STEUS, LTXA1, DATUV |
| CRHD / CRTX (puesto de trabajo) | OBJTY = 'A', OBJID | ARBPL, WERKS, VERWE / KTEXT |

## Planificación (MRP)

`PLAF` (orden previsional): `PLNUM`, `MATNR`, `PLWRK`, `GSMNG`, `PSTTR`/`PEDTR`, `PAART`, `DISPO`.
Datos MRP del material en `MARC` (`DISMM`, `DISPO`, `BESKZ`).

## Cómo se relacionan

- Orden → operaciones: `AFKO-AUFPL` = `AFVC-AUFPL`; cantidades por `AUFPL` + `APLZL` en `AFVV`.
- Orden → componentes: `AFKO-RSNUM` = `RESB-RSNUM` (o `RESB-AUFNR`).
- Orden → estado: `AUFK-OBJNR` = `JEST-OBJNR`; operación → estado: `AFVC-OBJNR`.
- Puesto de trabajo: `AFVC-ARBID` / `PLPO-ARBID` = `CRHD-OBJID` con `OBJTY = 'A'`.
