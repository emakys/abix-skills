# Consultas QM verificadas

Para la tool `GetSqlQuery` del servidor MCP `sap-adt` (solo lectura). Cada consulta se ejecutó en un
S/4HANA 2023. Reemplazar solo los `{marcadores}`; lotes de inspección (12 posiciones) y avisos van con
ceros a la izquierda. El SQL libre de ADT usa sintaxis ABAP SQL: con alias de tabla se escribe
`A~CAMPO` (`A.CAMPO` corta la sentencia) y no acepta líneas de más de 255 caracteres. `{idioma}` =
clave de idioma de una letra (`S` español, `E` inglés…): la del usuario; en QM el campo es `SPRACHE`.

Cada consulta va en UNA sola línea de 200 caracteres como máximo, contando los valores ya reemplazados: en ECC (SAP_BASIS 7.50) el SQL libre
de ADT une las líneas sin espacio (`FROM DD02L` + `WHERE` → `DD02LWHERE`) y una línea más larga falla;
en S/4HANA el mismo formato funciona.

## Contenido
- Lote de inspección
- Resultados y decisión de empleo
- Configuración del material
- Avisos de calidad
- Textos de catálogo y tipos

## Lote de inspección

```sql
SELECT PRUEFLOS, ART, HERKUNFT, WERK, MATNR, CHARG, LOSMENGE, MENGENEINH, EBELN, MBLNR, AUFNR, ENSTEHDAT, OBJNR FROM QALS WHERE PRUEFLOS = '{lote}'
```

Lotes de un material en un centro:

```sql
SELECT PRUEFLOS, ART, HERKUNFT, CHARG, LOSMENGE, ENSTEHDAT FROM QALS WHERE MATNR = '{material}' AND WERK = '{centro}'
```

## Resultados y decisión de empleo

```sql
SELECT A~MERKNR, B~MITTELWERT, B~MBEWERTG FROM QAMV AS A INNER JOIN QAMR AS B ON B~PRUEFLOS = A~PRUEFLOS AND B~VORGLFNR = A~VORGLFNR AND B~MERKNR = A~MERKNR WHERE A~PRUEFLOS = '{lote}'
```

```sql
SELECT PRUEFLOS, VKATART, VCODEGRP, VCODE, VDATUM, VNAME, KZART FROM QAVE WHERE PRUEFLOS = '{lote}'
```

## Configuración del material

Tipos de inspección activos para el material (si falta el tipo del origen, no se crea el lote):

```sql
SELECT A~ART, B~KURZTEXT, A~AKTIV FROM QMAT AS A INNER JOIN TQ30T AS B ON B~ART = A~ART WHERE A~MATNR = '{material}' AND A~WERKS = '{centro}' AND B~SPRACHE = '{idioma}'
```

## Avisos de calidad

```sql
SELECT QMNUM, QMART, QMTXT, MATNR, CHARG, EBELN, PRUEFLOS, ERDAT, OBJNR FROM QMEL WHERE QMNUM = '{aviso}'
```

## Textos de catálogo y tipos

Texto de un código (por ejemplo la decisión de empleo, catálogo `3`):

```sql
SELECT KATALOGART, CODEGRUPPE, CODE, KURZTEXT FROM QPCT WHERE KATALOGART = '{catalogo}' AND CODEGRUPPE = '{grupo_codigos}' AND SPRACHE = '{idioma}'
```

```sql
SELECT HERKUNFT, HERKTXT FROM TQ31T WHERE SPRACHE = '{idioma}'
```
