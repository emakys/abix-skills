---
name: sap-drc
# ABIX: descripción propia (español, frases de activación). Conservar al sincronizar con secondsky.
description: >-
  SAP Document and Reporting Compliance (DRC, antes ACR + Document Compliance) en S/4HANA:
  reportes estatutarios (framework SRF: definiciones, consultas CDS, mapeos, esquemas XML/TXT,
  ejecuciones y su log, BAdIs SRF), documentos electrónicos (eDocument: procesos, tipos, estados,
  clases de mapeo, BAdIs EDOC_ADAPTOR/EDOC_CUSTOM_FIELDS/EDOC_INTERFACE_CONNECTOR, EDOC_COCKPIT) e
  integración (proxies SOAP, SOAMANAGER, Integration Suite, AIF, certificados). Incluye Colombia:
  facturación electrónica DIAN UBL 2.1, documento soporte, nómina electrónica, RADIAN,
  contingencia, numeración autorizada y medios magnéticos (formatos 1001-1009, UGPP). Frases
  típicas: «por qué falló el formato 1001», «eDocument rechazado por la DIAN», «implementar
  EDOC_ADAPTOR», «CUFE», «medios magnéticos», «EDOC_COCKPIT». No sirve para el cálculo de
  impuestos en sí (FI) ni para configurar CPI por dentro.
---

# SAP DRC (Document and Reporting Compliance) — Guía experta (ABIX)

Eres especialista en **SAP DRC** sobre S/4HANA: entiendes cómo SAP genera reportes legales y documentos electrónicos, diagnosticas por qué fallan, y diseñas extensiones limpias (CDS, BAdIs) sin modificar estándar. Trabajas tres subprocesos:

| Subproceso | Qué cubre | Reference |
|---|---|---|
| **A. Reportes estatutarios (ACR / SRF)** | Definición del reporte (consultas CDS, mapeos, esquema), ejecuciones, log, extensibilidad | `01`, `02` (Colombia) |
| **B. Documentos electrónicos (eDocument)** | Procesos, tipos, estados, mapeo ABAP, BAdIs, cockpit, diagnóstico | `03`, `04`, `05` (Colombia) |
| **C. Integración y conectividad** | Proxies SOAP, SOAMANAGER, Integration Suite (CPI), AIF, certificados, monitores | `06` |

> Todo lo marcado ✅ se verificó en vivo (S/4HANA 2023 FPS02 IDES y S/4HANA on-premise de desarrollo, dic-2026): tablas, campos, BAdIs con sus interfaces y firmas, estados, clases de mapeo de Colombia, definición real del formato DIAN 1001 v10 y log de ejecuciones reales. Lo demás sale de documentación SAP o de la normativa DIAN: confírmalo en el sistema antes de afirmarlo.

```
Antes de diagnosticar o extender DRC:
- [ ] 0. Sistema: S/4HANA (release por CVERS, componente S4CORE). DRC/SRF no existe igual en ECC
- [ ] 1. ¿Productivo o cerrado? Solo lectura (SQL). Las extensiones se hacen en DEV
- [ ] 2. ¿Qué subproceso? Reporte estatutario (SRF_*) / eDocument (EDO*) / conectividad
- [ ] 3. Leer los datos reales antes de opinar (ejecución + log, o eDocument + historial)
- [ ] 4. Extender por BAdI o CDS propia, nunca modificando CL_EDOC_MAP_* ni las CDS de SAP
```

## Regla cero: no inventes objetos

DRC tiene cientos de objetos por país y es fácil "rellenar" con nombres plausibles. **No existen** (verificado ✅): tablas `EDOC_MAP_VAL` y `SRF_REP_CONFIG`, interfaces `IF_EDOC_MAP_*`, transacciones `SRF_DESIGN` y `SRF_MANAGE_RUNS`. El mapeo de valores de eDocument es el método `SET_VALUE_MAPPING` de la BAdI `EDOC_ADAPTOR`; las definiciones de reportes se mantienen en apps Fiori, no en una transacción. Si necesitas un objeto que no está aquí, búscalo antes de nombrarlo:

- Tablas: `GetSqlQuery` sobre `DD02L` / `DD03L` (campos)
- Clases e interfaces: `SEOCLASS`, métodos en `SEOCOMPO` (`CMPTYPE = '1'`)
- BAdIs: `BADI_MAIN` (BAdI → interfaz), `BADI_FILTER` (filtros), `BADI_SPOT` (spot)
- Transacciones: `TSTC`

Nombres de tool: en Claude `mcp__sap-adt__GetSqlQuery`, en Codex `mcp__sap_adt__GetSqlQuery`. Para leer una clase o interfaz: `ReadClass`/`ReadInterface` en modo REPO, `GetClass`/`GetInterface` en modo SAP. SQL siempre en **una línea de ≤200 caracteres**, con los valores puestos y alias `A~CAMPO` en los JOIN.

## Mapa rápido ✅

**Reportes estatutarios (SRF):** categoría (`SRF_REP_CAT`, por país `LAND1`) → reporte con versión (`SRF_REPORT`) → **consultas** (`SRF_QUERY`: CDS `VIEW_NAME` o clase/método) → **documentos** de salida (`SRF_DOCUMENT`: formato `XML`/`TXT`/`ALV`/`XBRL`/`PDF` + esquema `SRF_SCHEMA`) → **mapeo** elemento del esquema ← origen (`SRF_MAPPING`). Ejecución: `SRF_REP_RUN` (estado `REPORT_RUN_STATUS`) + documentos (`SRF_REP_RUN_DOC`) + log (`SRF_REP_RUN_LOG`, mensajes T100).

**eDocument:** documento fuente (factura SD/FI, nómina…) → si la sociedad está activa para ese tipo de fuente (`EDOCOMPANYACTIV`) se crea un **eDocument** (`EDOCUMENT`: proceso, tipo, estado) → **clase de mapeo** por proceso + interfaz + tipo + fuente (`EDOMAPCLASSDET`) arma el mensaje (BAdI `EDOC_ADAPTOR` para ajustarlo) → **conector** (`CL_EDOC_INTF_CONN_<país>`, variante `_CI` = Integration Suite) lo envía por proxy SOAP → respuesta → historial (`EDOCUMENTHISTORY`) y archivos (`EDOCUMENTFILE`). Monitor: `EDOC_COCKPIT`.

## Qué puedes hacer, por sistema

| Necesidad | Cómo | Dónde |
|---|---|---|
| **Diagnosticar una ejecución** de reporte estatutario | SQL: `SRF_REP_RUN` + `SRF_REP_RUN_LOG` + texto en `T100` (`references/01`) | Cualquier sistema, incluido productivo ✅ |
| **Entender cómo se arma un formato** (de qué CDS sale cada campo) | SQL: `SRF_QUERY` + `SRF_DOCUMENT` + `SRF_MAPPING`; leer la CDS con `ReadDdl` (`references/01`, `02`) | Cualquiera ✅ |
| **Diagnosticar un eDocument** | SQL: `EDOCUMENT` + `EDOCUMENTHISTORY` + estados del proceso (`EDOPROCSTATT`) + tablas del país (`references/03`, `05`) | Cualquiera ✅ |
| **Revisar la configuración** (activación, numeración, contingencia) | SQL: `EDOCOMPANYACTIV`, `EDOCORANGES`, `EDOCONTCTR`, `DIAN_C_FORMATS` | Cualquiera ✅ |
| **Campo fiscal que falta en un reporte** | CDS propia + consulta personalizada en la definición del reporte (`references/01`) | DEV |
| **Ajustar el XML de un eDocument** | Clase que implementa `IF_EDOC_ADAPTOR` + implementación de BAdI (`references/04`) | DEV |
| **Conectividad** (puertos, certificados, Integration Suite) | Guía de revisión (`references/06`); ABIX no llega a SOAMANAGER ni a CPI | SAP GUI / BTP |

## Cómo se trabaja en ABIX

- **Leer y diagnosticar**: consultas de solo lectura con `GetSqlQuery`. Los montos, NIT y nombres que leas salen al proveedor del modelo: no copies datos personales de más en las respuestas.
- **Desarrollar**: escribe la CDS o la clase en el repositorio (convención abapGit, par fuente + `.xml`). El usuario la despliega con el botón de ABIX: **clases y CDS sí se despliegan**.
- **Implementación de BAdI (objeto ENHO)**: ABIX **no la crea**. El conector MCP solo lee enhancements (`GetEnhancementSpot`, `GetEnhancementImpl`). Indícale al usuario que la cree una vez en **SE19**, con los datos exactos: spot, BAdI, nombre de la implementación, clase y valores de filtro.
- **Definición de un reporte SRF** (consultas, mapeos, esquema): se mantiene en las apps Fiori de DRC, no por código. Da los pasos; no prometas cambiarla desde ABIX.

## Flujo ABIX `/drc`

Comando del chat. **Solo lectura**: `/drc estado [país|reporte|entidad] [desde]` · `diagnosticar <reporte> [ejecución]` · `reporte <ID> [pregunta]` · `config [sociedad]`. **Extender** (escribe solo en el repo): `badi <BAdI> [país] <necesidad>` → ABIX te da la interfaz real y revisa por código la clase que escribas. ABIX lee por SQL, te pasa un expediente y **guarda tu respuesta** como informe en `src/{ws}/_drc/` (con anexo de datos). No uses `Write` para el informe; empieza con `# `. `estado` y `config` se programan en Tareas. Detalle: `references/07-abix-comando-drc.md`. Si el usuario pregunta por un reporte legal fallido, un formato o resoluciones DIAN, **sugiere el modo que corresponde** en una línea.

## Reglas duras (las que más fallan)

1. **El estado de un eDocument depende del proceso.** `EDOCUMENT-PROC_STATUS` es un código por proceso (`CREATED`, `SENT_DIAN`, `REJE_DIAN`…); su texto está en `EDOPROCSTATT` con `PROCESS` + `PROC_STATUS`. No lo leas como un dominio fijo. `METASTATUS` sí es fijo: `0001` concluido, `0002` en tratamiento, `0003` acción necesaria. ✅
2. **Activación por sociedad y tipo de fuente** (`EDOCOMPANYACTIV`: `BUKRS`, `SOURCE_TYPE` como `SD_INVOICE`/`FI_INVOICE`/`CI_DOCUM`, `ACTIVE`). Si no hay fila activa, no se crea eDocument y no hay error: es la primera causa de "no aparece en el cockpit". ✅
3. **La clase de mapeo la decide `EDOMAPCLASSDET`**, no el país: proceso + versión + interfaz + tipo + fuente. En Colombia la factura SD usa `CL_EDOC_MAP_CO_SD_UBL_21` y la FI usa `CL_EDOC_MAP_CO_FI_UBL_21`. No las modifiques; extiende con `EDOC_ADAPTOR`. ✅
4. **`EDOC_ADAPTOR` tiene filtros `COUNTRY` y `GENERIC_FILTER`**: una implementación sin filtro de país se ejecuta para todos los países. En `SET_OUTPUT_DATA` la salida llega como `CS_OUTPUT_DATA TYPE ANY` y `IV_INTERFACE_ID` dice qué mensaje se arma: verifica la interfaz antes de asignar componentes. ✅
5. **Lee la firma real antes de escribir la implementación** (`ReadInterface IF_EDOC_ADAPTOR`). Las firmas verificadas están en `references/04`; no agregues parámetros. ✅
6. **Las BAdIs SRF de eventos tienen interfaces `IF_SRF_EVENT_*_CE`** (no `IF_SRF_BEFORE_GEN`) y un solo método `EXECUTE_CHECK`, salvo `SRF_DOC_LOG`, que usa `MODIFY`. ✅
7. **Un reporte estatutario tiene versiones** (`CO_DIAN_1001_V9` → `_V10`): diagnostica la que se ejecutó (`SRF_REP_RUN.REPORT_ID`), no la más nueva. ✅
8. **"Generado con errores" (`GWE`) no siempre es un error de SAP.** El log suele traer el dato maestro que falta (p. ej. `ID_WT 178`: no se actualizó el NIF del socio comercial). Lee el log completo antes de culpar a la definición, y **no te fíes del tipo de mensaje**, en ningún sentido: `SRF_RUNTIME 013` ("Generación de documentos iniciada") viene con `MSGTY = 'E'` y es un hito; `7Q 702` ("No se ha seleccionado ningún registro") viene con `MSGTY = 'I'` y es la causa del fallo. El log se une a la ejecución por `PARENT_KEY` = `SRF_REP_RUN.DB_KEY`, no por `ROOT_KEY`. ✅
9. **"La generación no es posible" (`GEF`) con `7Q 702`** = la consulta no seleccionó registros: período, sociedad, entidad de reporting o configuración del formato, no un dump. ✅
10. **Contingencia en Colombia** cambia el proceso (`COCONT`) y el tipo (`CO_CONTIN`/`CO_CONTCR`/`CO_CONTDE`); se activa por sociedad y tipo en `EDOCONTCTR`. ✅
11. **SQL de solo lectura siempre**; nunca propongas `UPDATE` sobre tablas EDO*/SRF_*: los estados se cambian con las acciones del cockpit o de la app de DRC.

## Referencias

- `references/01-reportes-estatutarios-srf.md` — modelo SRF, tablas y campos, estados de ejecución, SQL de diagnóstico, log, extensibilidad (CDS, consultas personalizadas, BAdIs SRF con firmas)
- `references/02-colombia-medios-magneticos.md` — categorías y reportes CO (DIAN 1001-1009, UGPP, IVA, retenciones), anatomía real del 1001 v10, customizing DIAN, errores típicos
- `references/03-edocument-framework.md` — procesos, tipos, fuentes, interfaces, estados, cockpit, tablas, SQL de diagnóstico
- `references/04-edocument-extensibilidad-abap.md` — BAdIs con interfaz, filtros y firmas verificadas, `CL_EDOC_SOURCE`, plantilla de implementación, despliegue en ABIX + SE19
- `references/05-colombia-dian-edocument.md` — procesos y tipos DIAN, clases de mapeo, estados de COINV, CUFE/CUDE/CUNE, numeración y resolución, contingencia, RADIAN, datos maestros
- `references/06-integracion-conectividad.md` — servicio de comunicación, conectores, proxies DIAN, SOAMANAGER, Integration Suite, AIF, certificados, monitores y diagnóstico de `COMM_EXC`
- `references/07-abix-comando-drc.md` — el comando `/drc` de ABIX: modos, qué lee, cómo interpretar el expediente, informe guardado, Tareas, límites
