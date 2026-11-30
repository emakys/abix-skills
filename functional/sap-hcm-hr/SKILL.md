---
name: sap-hcm-hr
# ABIX: descripción propia (español, frases de activación). Conservar al sincronizar con secondsky.
description: >-
  Consultoría funcional SAP HCM (on-premise) en S/4HANA: administración de personal (infotipos
  PA), gestión organizacional (OM), tiempos y evaluación de tiempos, nómina (esquemas, reglas,
  clusters), conceptos de nómina y estados de ocupación, con consultas verificadas contra el
  diccionario real y cuidado de los datos personales. Se usa para dudas de proceso de recursos
  humanos, customizing o diagnóstico HCM y para leer datos HCM en el sistema. Frases típicas:
  «infotipo 2001», «la evaluación de tiempos da error», «estructura organizativa», «concepto de
  nómina», «PG 186».
module: HCM
---

# SAP HCM en S/4HANA

## Antes de responder: verifica en el sistema

Con SAP conectado, lo que se afirme sobre datos o customizing se comprueba con la tool `GetSqlQuery`
del servidor MCP `sap-adt`, solo lectura. Nombre completo según el cliente: Claude Code
`mcp__sap-adt__GetSqlQuery`; Codex `mcp__sap_adt__GetSqlQuery`. Ante la duda, el de tu lista de tools.

**Datos personales**: lo que se lee del sistema se envía al proveedor del modelo. Consultar solo los
campos necesarios, preferir conteos y códigos a nombres, y no traer datos sensibles (salud, nómina
individual, documentos de identidad) salvo que el usuario lo pida expresamente.

```
Diagnóstico HCM:
- [ ] 0. Identificar si el sistema usa HCM (PA0000/HRP1000 con datos) y la agrupación de país (MOLGA)
- [ ] 1. Mensaje exacto (PG xxx infotipos, 72/3G xxx nómina y tiempos) y transacción
- [ ] 2. Registro vigente del infotipo (BEGDA/ENDDA) del número de personal
- [ ] 3. Customizing que gobierna el error (ver references/codigos-y-errores.md)
- [ ] 4. Contrastar con el sistema antes de afirmar la causa
- [ ] 5. Proponer la corrección por transacción o configuración, nunca tocando tablas
```

Las consultas de `references/consultas-verificadas.md` se probaron en un S/4HANA 2023 y no dependen de
un cliente concreto: reemplaza los `{marcadores}` con los datos del sistema conectado.

## Trampas que hay que respetar

- **Validez por fechas**: cada infotipo (`PAnnnn`) y objeto OM (`HRPnnnn`) tiene `BEGDA`/`ENDDA`; el
  registro vigente cumple `BEGDA <= fecha <= ENDDA` (el actual suele tener `ENDDA = '99991231'`).
- **Idioma en HCM es `SPRSL`** (`T512T`, `T503T`, `T529T`, `T554T`, `T529U`), no `SPRAS`. En OM
  (`HRP1000`) es `LANGU`.
- **Muchos textos dependen del país**: conceptos de nómina (`T512T`) y clases de absentismo por
  `MOLGA`; sin filtrar `MOLGA` salen duplicados de otros países.
- **Estado de ocupación (`PA0000-STAT2`)**: 3 activo, 0 dado de baja, 1 suspendido, 2 pensionista
  (textos en `T529U` con `STATN = '2'`).
- **Resultados de nómina en clusters (`PCL2`)**: no se leen por SQL. El índice de nóminas está en
  `HRPY_RGDIR`; el contenido se ve en SAP GUI (PC_PAYRESULT).
- **Nunca modificar tablas HCM directamente**: la corrección va por transacción (PA30, PO13…),
  BAPI o customizing.

## References

- `references/tablas-hcm.md` — infotipos, OM, nómina y tiempos con sus campos y relaciones.
- `references/consultas-verificadas.md` — consultas listas para `GetSqlQuery`.
- `references/codigos-y-errores.md` — tipos de objeto, relaciones OM, estados y mensajes frecuentes.
