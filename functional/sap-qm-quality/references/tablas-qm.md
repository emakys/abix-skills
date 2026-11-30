# Tablas QM

Verificado contra el diccionario de un S/4HANA 2023 (DD02L/DD03L); las tablas de QM son las mismas en
ECC. Ante la duda: `SELECT FIELDNAME FROM DD03L WHERE TABNAME = '…' AND AS4LOCAL = 'A'`.

## Contenido
- Lote de inspección y resultados
- Avisos de calidad
- Catálogos
- Configuración por material

## Lote de inspección y resultados

| Tabla | Clave | Campos útiles |
|---|---|---|
| QALS (lote) | PRUEFLOS | ART (tipo de inspección), HERKUNFT (origen), WERK, MATNR, CHARG, LOSMENGE, MENGENEINH, EBELN, MBLNR, AUFNR, ENSTEHDAT, OBJNR |
| QAMV (características) | PRUEFLOS, VORGLFNR, MERKNR | KURZTEXT, MENGENEINH |
| QAMR (resultados) | PRUEFLOS, VORGLFNR, MERKNR | MITTELWERT, MBEWERTG (valoración), ANZFEHLER |
| QASE (resultados individuales) | PRUEFLOS, VORGLFNR, MERKNR, … | valores por muestra |
| QAVE (decisión de empleo) | PRUEFLOS | VKATART, VCODEGRP, VCODE, VDATUM, VNAME, KZART |

El estado del lote está en `JEST` por `QALS-OBJNR`.

## Avisos de calidad

`QMEL` (cabecera, compartida con PM): `QMNUM`, `QMART`, `QMTXT`, `MATNR`, `CHARG`, `EBELN`, `MBLNR`,
`AUFNR`, `PRUEFLOS`, `ERDAT`, `OBJNR`. Posiciones de defecto `QMFE`, causas `QMUR`, medidas `QMSM`.

## Catálogos

`QPCD` (códigos) y `QPCT` (textos: `KATALOGART`, `CODEGRUPPE`, `CODE`, `SPRACHE`, `KURZTEXT`). Tipos de
catálogo en `TQ15T` (ver `codigos-y-errores.md`).

## Configuración por material

| Tabla | Campos útiles |
|---|---|
| QMAT (tipo de inspección por material) | MATNR, WERKS, ART, AKTIV |
| TQ30 / TQ30T (tipos de inspección) | ART / KURZTEXT, SPRACHE |
| TQ31 / TQ31T (orígenes de lote) | HERKUNFT / HERKTXT, SPRACHE |
| PLMK (características del plan de inspección) | plan, operación y característica |
