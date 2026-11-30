---
name: sap-jva-joint-venture
# ABIX: descripción propia (español, frases de activación). Conservar al sincronizar con secondsky.
description: >-
  Consultoría funcional SAP JVA (Joint Venture Accounting, industria Oil & Gas y energía) en
  S/4HANA: ventures, acuerdos de operación (JOA), grupos y clases de participación, partners y sus
  porcentajes, indicadores de recuperación, cutback, Joint Interest Billing y cash calls, sobre
  FI/CO, con consultas verificadas contra el diccionario real. Se usa para dudas de proceso o
  customizing de joint ventures y para leer datos JV en el sistema. Frases típicas: «el cutback no
  reparte», «cash call», «JIB», «grupo de participación», «indicador de recuperación».
module: JVA
---

# SAP JVA en S/4HANA

## Antes de responder: verifica en el sistema

Con SAP conectado, lo que se afirme sobre datos o customizing se comprueba con la tool `GetSqlQuery`
del servidor MCP `sap-adt`, solo lectura. Nombre completo según el cliente: Claude Code
`mcp__sap-adt__GetSqlQuery`; Codex `mcp__sap_adt__GetSqlQuery`. Ante la duda, el de tu lista de tools.

```
Diagnóstico JVA:
- [ ] 0. Identificar si la sociedad usa JVA: ¿hay ventures en T8JV para esa sociedad?
- [ ] 1. Mensaje exacto (clase GJ) y transacción
- [ ] 2. Datos JV del objeto de coste (CSKS/PRPS/AUFK: VNAME, RECID, ETYPE) y de la contabilización (ACDOCA)
- [ ] 3. Venture, grupo de participación válido a la fecha (T8JG) y porcentajes de los partners (T8J9C)
- [ ] 4. Contrastar con el sistema antes de afirmar la causa
- [ ] 5. Proponer la corrección por transacción o configuración, nunca tocando tablas
```

Las consultas de `references/consultas-verificadas.md` se probaron en un S/4HANA 2023 y no dependen de
un cliente concreto: reemplaza los `{marcadores}` con los datos del sistema conectado.

## Trampas que hay que respetar

- **Las tablas de JVA son `T8J*`** y están por sociedad (`BUKRS`): `T8JV` venture, `T8JF` grupo de
  participación, `T8JG` grupo válido por fecha, `T8J9C` porcentajes de los partners, `T8JO` partner,
  `T8JJ` indicador de recuperación, `T8JU` acuerdo de operación (JOA). Nombres como `T8J1`, `T8J2`,
  `T8J3`, `GJUBI` o `GJHIST` **no existen**: no usarlos.
- **La venture se hereda del objeto de coste**: `CSKS`, `PRPS` y `AUFK` llevan `VNAME`, `RECID`
  (indicador de recuperación) y `ETYPE` (clase de participación). Un PEP sin venture da GJ 027.
- **En ACDOCA**: `VNAME`, `EGRUP`, `RECID`, `ETYPE`, `VPTNR` (partner), `BTYPE` (tipo de facturación),
  `JVACTIVITY`.
- **Los grupos de participación tienen validez**: el vigente es el de `T8JG` con la mayor `FDATE`
  menor o igual a la fecha.
- **Nunca modificar tablas JVA directamente**: la corrección va por transacción o customizing.

## References

- `references/tablas-jva.md` — tablas `T8J*`, campos JV en objetos de coste y ACDOCA, cómo se unen.
- `references/consultas-verificadas.md` — consultas listas para `GetSqlQuery`.
- `references/codigos-y-errores.md` — mensajes frecuentes (clase GJ) y dónde mirar.
