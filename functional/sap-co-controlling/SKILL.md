---
name: sap-co-controlling
# ABIX: descripción propia (español, frases de activación). Conservar al sincronizar con secondsky.
description: >-
  Consultoría funcional SAP CO en S/4HANA: centros de coste y de beneficio, órdenes internas,
  clases de actividad, imputaciones, repartos y distribuciones, liquidaciones, CO-PA, costes de
  producto y cierre de período sobre el Universal Journal (ACDOCA), con consultas verificadas
  contra el diccionario real. Se usa para dudas de proceso, customizing o diagnóstico de
  controlling y para leer datos CO en el sistema. Frases típicas: «la orden no liquida», «ciclo de
  reparto», «centro de beneficio por defecto», «costes reales del centro de coste», «KI 235».
module: CO
---

# SAP CO en S/4HANA

## Antes de responder: verifica en el sistema

Con SAP conectado, lo que se afirme sobre datos o customizing se comprueba con la tool `GetSqlQuery`
del servidor MCP `sap-adt`, solo lectura. Nombre completo según el cliente: Claude Code
`mcp__sap-adt__GetSqlQuery`; Codex `mcp__sap_adt__GetSqlQuery`. Ante la duda, el de tu lista de tools.

```
Diagnóstico CO:
- [ ] 0. Identificar el sistema y qué usa: ¿existe ACDOCA? (si no, es ECC: costes en COEP/COSP);
         componentes activos del área en TKA00 (centros de coste, órdenes, proyectos, CO-PA)
- [ ] 1. Mensaje exacto (KI xxx, KO xxx, KD xxx) y transacción
- [ ] 2. Área de controlling de la sociedad (TKA02) y objeto CO afectado (OBJNR)
- [ ] 3. Movimientos reales en ACDOCA (ledger 0L) y maestro del objeto
- [ ] 4. Customizing que gobierna el error (ver references/errores-y-decisiones.md)
- [ ] 5. Proponer la corrección por transacción o configuración, nunca tocando tablas
```

Las consultas de `references/consultas-verificadas.md` se probaron en un S/4HANA 2023 y no dependen de
un cliente concreto: reemplaza los `{marcadores}` con los datos del sistema conectado. Si una consulta
devuelve 0 filas, confirmar primero que el componente está activo (TKA00) antes de concluir. Para una consulta nueva, revisa antes los campos en `DD03L`.

## Trampas de S/4HANA que hay que respetar

- **La clase de coste es la cuenta de mayor**: en ACDOCA es `RACCT` (no existe `KSTAR`). El tipo
  está en `SKA1-GLACCOUNT_TYPE` (`P` costes primarios o ingresos, `S` costes secundarios) y la
  categoría CO en `CSKB-KATYP`.
- **Costes reales en ACDOCA**: centro de coste `RCNTR`, orden `AUFNR`, PEP `PS_PSP_PNR`, objeto CO
  `OBJNR`, operación CO `VRGNG`, cantidad `MSL` (no `MENGE`). Siempre `RLDNR = '0L'`.
- **`COSP`/`COSS` son vistas** y `COEP` redirige a ACDOCA: para leer, ir a ACDOCA.
- **Textos con idioma**: la mayoría usa `SPRAS`, pero `TKT09` (versiones) y `SETHEADERT` (grupos)
  usan `LANGU`. Usar el idioma del usuario (`'S'` español, `'E'` inglés), no uno fijo.
- **Prefijo de `OBJNR`** = tipo de objeto (`KS` centro de coste, `OR` orden, `PR` PEP, `KL` clase de
  actividad, `NV` operación de grafo, `AO` objeto de reconciliación). Un prefijo desconocido se lee
  en `TBO00`/`TBO01`.
- **Reparto (`RKIU`) vs distribución (`RKIV`)**: el reparto usa una clase de coste secundaria y
  pierde la cuenta origen; la distribución conserva la clase de coste primaria.
- **Nunca modificar tablas CO directamente**: la corrección va por transacción o customizing.

## References

- `references/acdoca-co-y-objetos.md` — campos CO de ACDOCA, objetos CO y `OBJNR`, operaciones
  `VRGNG`, qué es tabla y qué es vista.
- `references/consultas-verificadas.md` — consultas listas para `GetSqlQuery`: área CO, centros de
  coste y de beneficio, órdenes, costes reales, reglas de liquidación, clases de actividad, grupos.
- `references/errores-y-decisiones.md` — mensajes CO frecuentes y dónde mirar, liquidación,
  repartos, tipos de orden.
