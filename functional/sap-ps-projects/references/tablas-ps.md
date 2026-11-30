# Tablas PS

Verificado contra el diccionario de un S/4HANA 2023 (DD02L/DD03L); las tablas de PS son las mismas en
ECC (los costes reales en ECC están en COEP/COSP en lugar de ACDOCA). Ante la duda:
`SELECT FIELDNAME FROM DD03L WHERE TABNAME = '…' AND AS4LOCAL = 'A'`.

## Contenido
- Proyecto y PEP
- Jerarquía y fechas
- Grafos e hitos
- Presupuesto y costes
- Cómo se unen

## Proyecto y PEP

| Tabla | Clave | Campos útiles |
|---|---|---|
| PROJ (definición de proyecto) | PSPNR (interno) | PSPID (externo), POST1, PROFL (perfil), VBUKR, VKOKR, PRCTR, OBJNR |
| PRPS (elemento PEP) | PSPNR (interno, 8 posiciones) | POSID (externo), POST1, PSPHI (proyecto), STUFE (nivel), PLAKZ, BELKZ, FAKKZ, PBUKR, PKOKR, PRCTR, OBJNR |

## Jerarquía y fechas

- `PRHI`: `POSNR` (PEP), `PSPHI` (proyecto), `UP` (superior), `DOWN` (primer inferior), `LEFT`/`RIGHT`
  (hermanos).
- `PRTE`: fechas del PEP (`POSNR`, `PSTRT`/`PENDE` planificadas, `ISTRT` real).

## Grafos e hitos

- Grafo: orden con `AUFK-AUTYP = '20'`, cabecera en `AFKO` (`OBJNR` con prefijo `NP`), actividades en
  `AFVC` (prefijo `NV`).
- Hitos: `MLST` (`MLSTN`, `PSPNR` o `AUFPL`, `LST_ACTDT` fecha real).

## Presupuesto y costes

- Presupuesto total `BPGE` y anual `BPJA` por `OBJNR` (`WRTTP` tipo de valor, `VORGA` operación,
  `VERSN`, `WTGES` importe). Vacías si el sistema no usa el presupuesto de PS.
- Costes reales en ACDOCA por `PS_PSP_PNR` (PEP interno), ledger `0L`.
- `RPSCO`: base de datos de información del proyecto (totales).

## Cómo se unen

- PEP externo → interno: `PRPS-POSID` → `PRPS-PSPNR`.
- PEP → proyecto: `PRPS-PSPHI` = `PROJ-PSPNR`.
- PEP → costes: `PRPS-PSPNR` = `ACDOCA-PS_PSP_PNR`.
- PEP → estado y liquidación: `PRPS-OBJNR` = `JEST-OBJNR` = `COBRB-OBJNR`.
