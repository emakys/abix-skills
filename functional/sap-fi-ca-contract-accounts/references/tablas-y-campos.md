# Tablas y campos FI-CA

Verificado en el diccionario de un S/4HANA 2023 con FI-CA. Las mismas tablas existen en ECC.

## Contenido
- Datos maestros: cuenta contrato
- Documentos y partidas
- Pagos, devoluciones y reclamación
- Bloqueos
- Operaciones, determinación de cuentas y eventos
- Valores fijos útiles
- Tablas de textos

## Datos maestros: cuenta contrato

| Tabla | Qué guarda | Clave | Campos útiles |
|---|---|---|---|
| `FKKVK` | Cabecera de la cuenta contrato | `VKONT` | `APPLK`, `VKTYP` (tipo de cuenta), `VKBEZ`, `ERDAT`, `LOEVM` (borrado), `WAERS` |
| `FKKVKP` | Datos de la cuenta por interlocutor | `VKONT` + `GPART` | `OPBUK` (sociedad de partidas abiertas), `STDBK` (sociedad estándar), `MAHNV` (procedimiento de reclamación), `EZAWE`/`AZAWE` (vía de pago entrante/saliente), `ABWRE`/`ABWVK` (pagador o cuenta alternativos), `STRAT` (estrategia de cobro) |

El interlocutor (`GPART`) es el business partner (`BUT000`). En S/4HANA siempre lo es.

## Documentos y partidas

| Tabla | Qué guarda | Clave | Índices secundarios | Campos útiles |
|---|---|---|---|---|
| `DFKKKO` | Cabecera del documento | `OPBEL` | — | `APPLK`, `BLART`, `HERKF` (origen), `BUDAT`, `BLDAT`, `CPUDT`, `ERNAM`, `WAERS`, `XBLNR`, `STBEL` (documento de anulación) |
| `DFKKOP` | Posiciones de interlocutor (partidas) | `OPBEL` + `OPUPW` + `OPUPK` + `OPUPZ` | `VKONT`, `GPART`, `AUGBL`, `VTREF`, `ABWBL` | `BUKRS`, `GPART`, `VKONT`, `VTREF` (referencia al contrato), `HVORG`/`TVORG`, `HKONT`, `BETRH`/`BETRW`, `WAERS`, `FAEDN` (vencimiento neto), `AUGST`, `AUGDT`, `AUGBL`, `AUGRD`, `STAKZ`, `MAHNV`, `ABWBL`/`ABWTP` |
| `DFKKOPK` | Posiciones de mayor del documento | `OPBEL` + `OPUPK` | — | Cuenta y objeto de costo del lado de mayor |
| `DFKKOPW` | Posiciones de repetición | `OPBEL` + `OPUPW` + `WHGRP` | — | Grupo de repetición |

`OPUPW` = repetición, `OPUPK` = posición, `OPUPZ` = subposición. Importes: `BETRH` en moneda local,
`BETRW` en moneda de la transacción, con signo.

## Pagos, devoluciones y reclamación

| Tabla | Qué guarda | Clave | Campos útiles |
|---|---|---|---|
| `DFKKZK` | Cabecera del lote de pagos (FP05) | `KEYZ1` | `BUDAT`, `ANZPO` (posiciones), `WAERS`, `HERKF`, `BLART`, `AUGRD` |
| `DFKKZP` | Posiciones del lote de pagos | `KEYZ1` + `POSZA` | `BETRZ`, `SELT1`/`SELW1` (criterio de selección y valor), `OPBEL` (documento de pago), `XKLAE` (en aclaración) |
| `DFKKRK` | Cabecera del lote de devoluciones (FP09) | `KEYR1` | `BUDAT` |
| `DFKKRH` | Historial de devoluciones | `VKONT` + `GPART` + `RLBEL` | `OPBEL`, `KEYR1`, `POSRA`, `URBEL` (documento original) |
| `DFKKRP` | Posiciones del lote de devoluciones | `KEYR1` + `POSRA` | `BETRR`, `RLGRD` (motivo de devolución), `OPBEL`, `RLBEL` (documento de devolución) |
| `FKKMAKO` | Cabecera de reclamación | `LAUFD` + `LAUFI` + `GPART` + `VKONT` + `MAZAE` | `MAHNV`, `MAHNS` (nivel), `MSALM` (saldo reclamado), `AUSDT`, `XMSTO` (anulada) |
| `FKKMAZE` | Partidas reclamadas | — | Detalle por partida de la reclamación |
| `DFKKRAPT` | Historial de compensación y anulación por posición | `OPBEL` + `OPUPW` + `OPUPK` + `AUGBL` + `STBLG` | `AUGDT`, `STDAT` |
| `DFKKIA` | Historial de intereses | `OPBEL` + `OPUPW` + `OPUPK` + `OPUPZ` + `LFDNR` | `IKEY`, `IRATE`, `ABDAT`, `BISDAT`, `IOPBEL` (documento de intereses) |
| `DFKKCOH` | Cabecera de correspondencia | `COKEY` + `COTYP` | `COTYP`, `GPART`, `VKONT`, `LAUFD`, `LAUFI`, `FORMKEY` |

`FKKMAKO` no tiene índice por interlocutor: leerla por ejecución (`LAUFD` + `LAUFI`).

**Plan de pagos a plazos** (FPR1): no tiene tabla de cabecera propia. Las partidas originales quedan en
`DFKKOP` con `ABWTP = 'R'` y `ABWBL` = número del plan (`ABWBL` tiene índice); las cuotas son partidas
estadísticas (`STAKZ = 'R'`). `ABWTP` también marca `S` factura colectiva y `P` promesa de pago.

## Bloqueos

`DFKKLOCKS`, clave `LOOBJ1` + `LOTYP` + `PROID` + `LOCKR` + `FDATE` + `TDATE` + `GPART` + `VKONT`. **Sin
índice secundario**: leerla siempre con `LOOBJ1` + `LOTYP`.

| Campo | Qué es |
|---|---|
| `LOTYP` | Tipo de objeto bloqueado (tabla `TFK080B`, textos `TFK080BT`): `01` documento · `02` posición de documento · `04` cuenta · `05` interlocutor · `06` datos de cuenta por interlocutor · `51` relación objeto contrato–interlocutor–cuenta (PSCD) · otros (contratos, planes de facturación) |
| `LOOBJ1` | Clave del objeto: `06` → cuenta contrato (12) + interlocutor (10); `02` → documento (12) + `OPUPW` + `OPUPK` + `OPUPZ` |
| `PROID` | Proceso bloqueado (tabla `TFK080F`, textos `TFK080FT`): `01` reclamar · `02` pago recibido · `03` pago efectuado · `04` calcular intereses · `05` facturar · `07` reclamación de correspondencia · `09` contabilizar/compensar · `10` pagos (confirmar con `TFK080FT` del sistema) |
| `LOCKR` | Motivo de bloqueo, depende del proceso |
| `FDATE` / `TDATE` | Vigencia |

## Operaciones, determinación de cuentas y eventos

| Tabla | Qué guarda |
|---|---|
| `TFKHVO` / `TFKHVOT` | Operación principal (`HVORG`) por área de aplicación; textos con `APPLK` + `SPRAS` |
| `TFKTVO` / `TFKTVOT` | Operación parcial (`HVORG` + `TVORG`); textos con `APPLK` + `SPRAS`. `TFKTVO` tiene `BSCHL`, `HVORG_REV`/`TVORG_REV` (anulación) |
| `TFK033D` | Determinación de cuentas por área de contabilización (`BUBER`), con claves `KEY01…KEY08` y resultados `FUN01…FUN06` |
| `TFKFBM` | Eventos (`FBEVE`); `XBRFGEN` = admite función BRF+ |
| `TFKFBS` | Módulo estándar por evento (`FUNCS`) |
| `TFKFBC` | Módulo de cliente por evento (`FUNCC`): lo que agregó el cliente (FQEVENTS) |
| `TFK047X` | Estrategias de cobro con BRF+ (gestión pública) |

## Valores fijos útiles

| Campo (dominio) | Valores |
|---|---|
| `AUGST` (`AUGST_KK`) | vacío = abierta · `9` = compensada |
| `STAKZ` (`STAKZ_KK`) | `A` solicitud de anticipo · `B` oferta · `G` otros créditos estadísticos · `H` solicitud de depósito de garantía · `I` solicitud de anticipo de facturación · `J` solicitud de pago de facturación · `K` solicitud de correspondencia · `M` corresponsabilidad · `P` cuota fija · `Q` reducción de retenciones prevista · `R` posición de plan de pago a plazos · `S` posición de factura colectiva · `T` crédito estadístico para otros impuestos · `Z` orden de pago |
| `APPLK` (`APPLK_KK`) | `P` gestión pública · `R` suministradora · `T` telecomunicaciones · `V` seguros · `M` medios · `S` FI-CA ampliado · `C` FI-CA convergente · `X` desarrollo propio · `*` todas |

## Tablas de textos

| Valor | Tabla de textos | Campos |
|---|---|---|
| Motivo de compensación (`AUGRD`) | `TFK001AT` (sin mandante) | `SPRAS`, `AUGRD`, `TXT50` |
| Proceso bloqueado (`PROID`) | `TFK080FT` | `SPRAS`, `PROID`, `PTEXT` |
| Bloqueo de reclamación (`MANSP`) | `TFK047ST` | `SPRAS`, `MANSP`, `STEXT` |
| Clave de pago (`SPZAH`) | `TFK008T` | `SPRAS`, `ZAHLS`, `TEXTL` |
| Operación principal / parcial | `TFKHVOT` / `TFKTVOT` | `SPRAS`, `APPLK`, `HVORG` (+`TVORG`), `TXT30` |
