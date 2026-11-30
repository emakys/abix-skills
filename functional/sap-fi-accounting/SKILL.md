---
name: sap-fi-accounting
# ABIX: descripción propia (español, frases de activación). Conservar al sincronizar con secondsky.
description: >-
  Consultoría funcional SAP FI en S/4HANA: libro mayor, cuentas por pagar y por cobrar, activos
  fijos, bancos, impuestos y retenciones, programa de pagos (F110), compensaciones y cierre sobre
  el Universal Journal (ACDOCA), con consultas verificadas contra el diccionario real. Se usa para
  dudas de proceso, customizing o diagnóstico contable y para leer documentos FI en el sistema.
  Frases típicas: «por qué no compensa esta partida», «clase de documento», «retención en la
  fuente», «cuenta de mayor», «F110 no paga», «documento contable en ACDOCA».
module: FI
---

# SAP FI en S/4HANA

## Antes de responder: verifica en el sistema

Con SAP conectado, lo que se afirme sobre datos o customizing se comprueba con la tool `GetSqlQuery`
del servidor MCP `sap-adt`, solo lectura. El nombre completo depende del cliente: Claude Code
`mcp__sap-adt__GetSqlQuery`; Codex `mcp__sap_adt__GetSqlQuery`. Ante la duda, el de tu lista de tools.

```
Diagnóstico FI:
- [ ] 0. Identificar el sistema: ¿existe ACDOCA? (`SELECT TABNAME FROM DD02L WHERE TABNAME = 'ACDOCA' AND AS4LOCAL = 'A'`). Si no, es ECC: posiciones en BSEG
- [ ] 1. Mensaje exacto (clase y número: F5 xxx, FB xxx, AA xxx) y transacción
- [ ] 2. Cabecera del documento en BKPF y posiciones en ACDOCA (ledger 0L)
- [ ] 3. Customizing que gobierna el error (ver references/claves-clases-y-errores.md)
- [ ] 4. Contrastar con el sistema antes de afirmar la causa
- [ ] 5. Proponer la corrección por transacción o configuración, nunca tocando tablas
```

Las consultas de `references/consultas-verificadas.md` se probaron en un S/4HANA 2023 y no dependen de
un cliente concreto: reemplaza los `{marcadores}` con los datos del sistema conectado. Si escribes una consulta nueva, revisa antes los campos con
`SELECT FIELDNAME FROM DD03L WHERE TABNAME = '…' AND AS4LOCAL = 'A'`.

## Trampas de S/4HANA que hay que respetar

- **ACDOCA no usa los nombres de campo de BSEG**: `RACCT` (no HKONT), `HSL` (no DMBTR), `TSL`
  (no WRBTR), `RWCUR` (no WAERS), `RBUKRS` (no BUKRS), `DRCRK` (no SHKZG), `POPER` (no MONAT),
  `RCNTR` (no KOSTL). Mapa completo: `references/acdoca-y-tablas-s4.md`.
- **Importes con signo** en ACDOCA: Haber negativo, Debe positivo. `SUM( HSL )` da el saldo directo;
  no se combina con `DRCRK` como se hacía con `SHKZG`.
- **Filtrar el ledger**: sin `RLDNR = '0L'` cada posición aparece una vez por ledger.
- **No está en ACDOCA**: referencia y texto de cabecera (`XBLNR`, `BKTXT` → BKPF) ni condiciones de
  pago y bloqueo (`ZTERM`, `ZFBDT`, `ZLSCH`, `ZLSPR` → BSEG, que sigue siendo tabla). `NETDT`
  (vencimiento neto) sí está en ACDOCA.
- **BSIK/BSAK/BSID/BSAD/BSIS/BSAS y GLT0 son vistas de compatibilidad**; para leer, ir a ACDOCA.
- **Posting keys**: 31 = Haber (factura de acreedor), 21 = Debe (abono de acreedor), 25 = Debe
  (pago a acreedor), 01 = Debe (factura de deudor), 15 = Haber (cobro). Tabla completa en
  `references/claves-clases-y-errores.md`.
- **Clases de documento**: cada cliente define las suyas (en un sistema, KN puede no ser estándar).
  Antes de nombrar una clase, leer `T003`/`T003T` del sistema.
- **Nunca modificar tablas FI directamente**: la corrección va por transacción, BAPI o customizing.

## References

- `references/acdoca-y-tablas-s4.md` — mapa de campos BSEG/BKPF → ACDOCA, qué es tabla y qué es
  vista en S/4, ledgers, monedas y anulaciones.
- `references/consultas-verificadas.md` — consultas listas para `GetSqlQuery`: documento, partidas
  abiertas de acreedor y deudor, saldo de cuenta, períodos abiertos, programa de pagos.
- `references/claves-clases-y-errores.md` — claves de contabilización, clases de documento y dónde
  mirar para los errores FI más frecuentes.
