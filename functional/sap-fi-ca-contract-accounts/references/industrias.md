# FI-CA por industria

El núcleo (cuenta contrato, DFKKKO/DFKKOP, pagos, compensación, reclamación, bloqueos) es el mismo en
todas. Lo que cambia es el **área de aplicación** (`APPLK`), qué guarda la referencia al contrato de la
partida (`DFKKOP-VTREF`, con índice) y de dónde vienen las facturas. Tablas verificadas en un S/4HANA
2023 con PSCD, IS-U y FI-CA ampliado instalados; el mismo formato de consultas que
`consultas-verificadas.md` (una línea, ≤200 caracteres con los valores puestos).

Paso 0: qué variante usa el sistema → `APPLK` de un documento (`DFKKKO`) y componentes en `CVERS`
(`IS-PS-CA` gestión pública, `IS-UT` suministros y telecomunicaciones, `FI-CAX` FI-CA ampliado).

## Contenido
- Gestión pública: PSCD y gestión tributaria (APPLK P)
- Suministros: IS-U (APPLK R)
- FI-CA ampliado y facturación convergente (APPLK S, C)
- Telecomunicaciones (APPLK T)
- Seguros (APPLK V)

## Gestión pública: PSCD y gestión tributaria (APPLK P)

- **Objeto contrato** (`DPSOB`, clave `PSOBKEY`): lo que se cobra (un impuesto, una licencia, una
  multa…), con su tipo (`PSOBTYP`). En la partida, `DFKKOP-VTREF` = `PSOBKEY` y `DFKKOP-PSOBTYP` = tipo.
- **Interlocutores del objeto** (`DPSOB_BP_ACC`): interlocutor + tipo de cuenta contrato + objeto.
- Bloqueos sobre la relación objeto contrato–interlocutor–cuenta: `DFKKLOCKS` con `LOTYP = '51'`.
- Gestión tributaria (TRM): declaraciones y formularios tributarios (Form Processing Framework) y
  estrategias de cobro, muchas veces con BRF+ (skill sap-brfplus, sección FI-CA/PSCD).

```sql
SELECT PSOBKEY, PSOBTYP, PSOBTXT, XDELE FROM DPSOB WHERE PSOBKEY = '{objeto_contrato}'
```

```sql
SELECT PARTNER, PARTNERACCTYP, PSOBKEY FROM DPSOB_BP_ACC WHERE PSOBKEY = '{objeto_contrato}'
```

Partidas de un objeto contrato (`VTREF` tiene índice):

```sql
SELECT OPBEL, OPUPK, VKONT, HVORG, TVORG, BETRH, FAEDN, AUGST FROM DFKKOP WHERE VTREF = '{objeto_contrato}'
```

## Suministros: IS-U (APPLK R)

- **Contrato** (`EVER`, clave `VERTRAG`): une la instalación (`ANLAGE`, tabla `EANL`) con la cuenta
  contrato (`VKONTO`). Punto de suministro `EVBS`, lecturas `EABL`, documento de facturación `ERCH`,
  documento de impresión (factura) `ERDK`.
- En la partida, `DFKKOP-VTREF` = contrato IS-U. La factura FI-CA nace de la facturación IS-U (`ERDK`).
- Depósitos de garantía: `FPSEC1` (crear); la solicitud aparece como partida estadística `STAKZ = 'H'`.

```sql
SELECT VERTRAG, VKONTO, ANLAGE, EINZDAT, AUSZDAT FROM EVER WHERE VKONTO = '{cuenta_contrato}'
```

## FI-CA ampliado y facturación convergente (APPLK S, C)

- Facturación en FI-CA (SAP Convergent Invoicing, parte de BRIM): **partidas facturables** (tablas
  `DFKKBIX*`, generadas por clase de partida) → **documento de liquidación** (`DFKKINVBILL_H`/`_I`) →
  **documento de facturación** (`DFKKINVDOC_H`/`_I`) → documento FI-CA. La cabecera FI-CA guarda el
  documento de facturación en `DFKKKO-INVDOCNO`.
- Errores de facturación: casos de aclaración (`DFKKINV_CFC`), órdenes de facturación (`DFKKINV_TRIG`).

```sql
SELECT INVDOCNO, APPLK, INV_PROCESS, INV_TYPE, GPART, VKONT FROM DFKKINVDOC_H WHERE INVDOCNO = '{documento_facturacion}'
```

```sql
SELECT OPBEL, INVDOCNO, BUDAT FROM DFKKKO WHERE OPBEL = '{documento}'
```

## Telecomunicaciones (APPLK T)

Usa el núcleo FI-CA y, en S/4HANA, normalmente la facturación convergente (sección anterior). La
referencia de la partida apunta al contrato del proveedor o del cliente.

## Seguros (APPLK V)

FI-CA para seguros (FS-CD): cobro de primas y pago de siniestros sobre el mismo núcleo. La partida se
refiere al objeto del seguro (póliza) en `VTREF`; la correspondencia puede llevar campos de la gestión
de pólizas. Confirmar en el sistema qué guarda `VTREF` antes de afirmarlo.
