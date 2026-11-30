# Tablas RE-FX

Verificado contra el diccionario de un S/4HANA 2023 (DD02L/DD03L); RE-FX usa las mismas tablas en ECC
con EA-FIN. Ante la duda: `SELECT FIELDNAME FROM DD03L WHERE TABNAME = '…' AND AS4LOCAL = 'A'`.

## Contenido
- Clave interna INTRENO
- Objetos de arquitectura y de uso
- Contrato
- Condiciones y flujo de caja
- Interlocutores y valoración IFRS 16

## Clave interna INTRENO

`VICAINTRENO`: `INTRENO`, `OBJTYPE`, `IDENTKEY`, `OBJNR`, `IMKEY`, `BUKRS`, `RECNNR` (contrato),
`SWENR` (unidad económica), `SGRNR` (terreno), `SGENR` (edificio), `SMENR` (objeto de alquiler).

## Objetos de arquitectura y de uso

| Tabla | Objeto | Clave externa | Campos útiles |
|---|---|---|---|
| VIBDBE | Unidad económica | BUKRS, SWENR | INTRENO, OBJNR, XWETEXT, VALIDFROM, VALIDTO |
| VIBDPR | Terreno | BUKRS, SWENR, SGRNR | INTRENO |
| VIBDBU | Edificio | BUKRS, SWENR, SGENR | INTRENO |
| VIBDRO | Objeto de alquiler | BUKRS, SWENR, SMENR | INTRENO, ROTYPE, XMETXT, VALIDFROM, VALIDTO |

## Contrato

`VICNCN`: `INTRENO`, `BUKRS`, `RECNNR`, `RECNTYPE` (clase de contrato, texto en `TIV2F`), `RECNTXT`,
`RECNBEG`, `RECNENDABS`, `RECNDACTIV` (activo desde), `OBJNR`.

## Condiciones y flujo de caja

| Tabla | Clave | Campos útiles |
|---|---|---|
| VICDCOND (condiciones) | CONDGUID | INTRENO, CONDTYPE (texto en `TIVCDCONDTYPET`), CONDVALIDFROM, CONDVALIDTO, UNITPRICE, CONDCURR, CALCRULE, DISTRULE |
| VICDCFPAY (flujo de caja) | CFPAYGUID | CONDGUID, INTRENO, DFAELL (vencimiento), DBERVON/DBERBIS (período), FLOWTYPE, BNWHR/BBWHR, LCNETAMOUNT/LCGROSSAMOUNT, CONDCURR |

## Interlocutores y valoración IFRS 16

- `VIBPOBJREL`: `INTRENO`, `PARTNER` (business partner), `ROLE`, `VALIDFROM`, `VALIDTO`.
- `VICERULE` (reglas de valoración del contrato): `INTRENO`, `VALIDFROM`, `VALIDTO`, `CERULE`,
  `CONSBEG`, `POSTBEG`, `ASSETOBJNR`, `INTERESTRATE`, `STATUSRULE`.
