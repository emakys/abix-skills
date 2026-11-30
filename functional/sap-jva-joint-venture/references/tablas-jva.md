# Tablas JVA

Verificado contra el diccionario de un S/4HANA 2023 (DD02L/DD03L). Ante la duda:
`SELECT FIELDNAME FROM DD03L WHERE TABNAME = '…' AND AS4LOCAL = 'A'`.

## Contenido
- Maestros y customizing (T8J*)
- Datos JV en objetos de coste y en ACDOCA
- Cómo se unen

## Maestros y customizing (T8J*)

| Tabla | Contenido | Clave | Campos útiles |
|---|---|---|---|
| T8JV | Joint venture | BUKRS, VNAME | VTYPE, VCLASS, OPERATOR, PAYTERMS, BMETHOD, TAXCODE |
| T8JVT | Texto de la venture | SPRAS, BUKRS, VNAME | VTEXT |
| T8JF | Grupo de participación | BUKRS, VNAME, EGRUP | OPSHARE, NOPSHARE, EGROUPACT |
| T8JFT | Texto del grupo | SPRAS, BUKRS, VNAME, EGRUP | EGTXT |
| T8JG | Grupo de participación válido | BUKRS, VNAME, ETYPE, FDATE | EGRUP |
| T8J9C | Porcentajes de partners del JOA | BUKRS, JOA, EGRUP, PARTN | EQSHARE, STOPPAY |
| T8JO | Partner | BUKRS, PARTN | INTCOCD, PERSON |
| T8JE | Clase de participación | BUKRS, ETYPE | |
| T8JJ / T8JJT | Indicador de recuperación (tipo de coste) | BUKRS, RECID | XRECR, BILLB / TTEXT |
| T8JU | Acuerdo de operación (JOA) | BUKRS, JOA | CONTRACT, PAYSET |
| T8JA | Tipo de liquidación | BILIND | |

## Datos JV en objetos de coste y en ACDOCA

- `CSKS`, `PRPS`, `AUFK`: `VNAME` (venture), `RECID` (indicador de recuperación), `ETYPE` (clase de
  participación).
- `ACDOCA`: `VNAME`, `EGRUP`, `RECID`, `ETYPE`, `VPTNR` (partner), `BTYPE`, `JVACTIVITY`.

## Cómo se unen

- Venture → grupos: `T8JV` (`BUKRS`, `VNAME`) = `T8JF`/`T8JG`.
- Grupo vigente: `T8JG` por `BUKRS`, `VNAME`, `ETYPE` con la mayor `FDATE` <= fecha → `EGRUP`.
- Porcentajes: `T8J9C` por `BUKRS`, `JOA`, `EGRUP` → `PARTN`, `EQSHARE`.
