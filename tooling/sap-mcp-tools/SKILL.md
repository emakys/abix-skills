---
name: sap-mcp-tools
# ABIX: descripción propia (español, frases de activación). Conservar al sincronizar con secondsky.
description: >-
  Guía de las tools MCP de SAP ADT (@mcp-abap-adt/core 8.13.0) que tiene el modelo en ABIX: la
  exposición readonly (68 tools, solo lectura), con nombres y parámetros exactos, qué tool usar
  para cada tarea (SQL libre, where-used, dumps, trazas, versiones, transportes), qué falla en ECC
  y qué NO existe (crear, activar, revisar sintaxis: eso lo hace ABIX). Se usa antes de llamar una
  tool MCP de SAP cuya firma no conozcas con certeza, o cuando una tool falle por nombre o
  parámetros.
---

# SAP MCP Tools en ABIX

En ABIX el modelo trabaja en el repo local y lee SAP con la exposición **readonly** de
`@mcp-abap-adt/core` 8.13.0: 68 tools, ninguna escribe. Nombre completo según el cliente:
Claude Code `mcp__sap-adt__<Tool>`; Codex `mcp__sap_adt__<Tool>`. Ante la duda, el de tu lista de tools.

```
Antes de llamar una tool de SAP:
- [ ] 0. Sistema: S/4HANA o ECC (bloque <sistema_sap>; si no está, ¿hay ACDOCA en DD02L?) → qué tools fallan
- [ ] 1. Tool y parámetros exactos: tabla de abajo o references/01-readonly-tools.md (nunca inventar nombres)
- [ ] 2. Solo lectura: si algo requiere escribir en SAP, lo hace ABIX (despliegue por botón); propónlo
- [ ] 3. Lo mínimo para decidir; traducir el resultado, no volcarlo
```

## Qué NO tienes (y quién lo hace)

- **Crear, modificar, activar o borrar objetos:** no existen en readonly. ABIX despliega desde el
  repo con un botón (ver `references/03-deploy-workflows.md`, solo como contexto).
- **Revisión de sintaxis del servidor:** tampoco. ABIX la corre después de cada turno (check-loop) y
  con `/validar`. `GetAbapSemanticAnalysis` analiza el código que le pasas (símbolos, tipos); no es
  la revisión de SAP.
- **Tests unitarios, transportes nuevos, publicar servicios:** no están en readonly.
- **Clase de test local:** no hay tool en readonly (`GetLocalTestClass` existe solo con escritura).
  En el repo está en `zcl_x.clas.testclasses.abap` (convención abapGit).

## Qué tool usar

| Tarea | Tool (parámetros) | Ojo |
|---|---|---|
| ¿Existe un objeto? | `SearchObject` (`object_name`: admite `Z*`; `object_type` opcional) | El parámetro es `object_name`, no `query` |
| Leer fuente | `ReadClass` (`class_name`), `ReadProgram`, `ReadDdl` (`ddl_name`)… | La fuente viene en `source_code`. Solo existen en readonly (con escritura son `Get*`) |
| Leer un include | `GetInclude` (`include_name`) | `ReadProgram` solo lee programas principales |
| Datos o customizing | `GetSqlQuery` (`sql_query`, `row_number`) | Una línea de ≤200 caracteres con los valores puestos; alias `A~CAMPO` |
| Contenido de una tabla | `GetTableContents` (`table_name`, `max_rows`) | |
| Tipos (dominio, elemento de datos) | `GetTypeInfo` (`type_name`) | |
| Dónde se usa un objeto | `GetWhereUsed` (`object_name`, `object_type`) | En ECC falla: SQL sobre `WBCROSSGT` |
| Programa de una transacción | SQL: `SELECT TCODE, PGMNA FROM TSTC WHERE TCODE = '…'` | `GetTransaction` responde "Not implemented" |
| Ampliaciones | `GetEnhancements` (`object_name`, `object_type`), `GetEnhancementSpot`, `GetEnhancementImpl` | `GetEnhancements` falla en ECC |
| Objetos de un paquete | `GetPackageContents` (`package_name`) | |
| Dumps (ST22) | `RuntimeListFeeds` (`feed_type: "dumps"`) → `RuntimeGetDumpById` (`dump_id`) | No existe `RuntimeListDumps`. El id del feed es una ruta: pasar el último segmento |
| Trazas (SAT) | `RuntimeListProfilerTraceFiles` → `RuntimeGetProfilerTraceData` (`view: "db_accesses"`) | `RuntimeAnalyzeProfilerTrace` y la vista `hitlist` cortan la conexión. Para perfilar: comando `/trace` |
| Versiones de un objeto | `GetObjectVersions` → `GetObjectVersionSource` / `GetObjectVersionDiff` | |
| Transportes (lectura) | `GetTransport` (`transport_number`), `ListTransports` | |
| Mensajes (SE91) | `ReadMessageClass`, `ReadMessageClassMessage` | |
| Errores de Gateway | `RuntimeGetGatewayErrorLog` | |

## Ejecutar código en SAP

`RuntimeRunClass` y `RuntimeRunProgram` **ejecutan** en el sistema conectado: úsalas solo si el
usuario lo pide. `RuntimeRunClass` devuelve `success: true` aunque la clase falle; el resultado real
está en el `output`. `RuntimeRunProgramWithProfiling` y `RuntimeRunClassWithProfiling` están
obsoletas; para perfilar, el comando `/trace` (el usuario captura en SAT y ABIX lee la traza).

## ECC (SAP_BASIS 7.50), verificado

- `GetWhereUsed` → "Error while converting object references"; `GetEnhancements` → "No suitable
  resource found". Usar SQL: `SELECT INCLUDE, NAME FROM WBCROSSGT WHERE OTYPE = 'TY' AND NAME = '…'`.
- `GetSqlQuery`: ADT une las líneas sin espacio y agrega su propio `INTO … UP TO` en la misma línea;
  más de ~200 caracteres falla con errores engañosos ("Field ROWS is unknown").
- `SearchSource` es solo on-premise.

## Errores frecuentes

| Error | Causa | Qué hacer |
|---|---|---|
| Tool inexistente | Nombre de otra exposición (`GetClass`, `CreateClass`…) o inventado | Usar el de la tabla de arriba |
| "Only one SELECT statement is allowed" | Alias con punto (`A.CAMPO`) | `A~CAMPO` |
| "Field ROWS/UP/INTO is unknown" (ECC) | Consulta de más de ~200 caracteres o en varias líneas | Una línea ≤200; partirla si no entra |
| 401 intermitente en `GetSqlQuery` | Ambiental | Si otra tool responde, la sesión está bien: avisar al usuario, no reintentar en bucle |
| "Error while importing object" en `ReadTable` | La tabla no existe en ese sistema | Confirmar con `SearchObject` |

## References

- `references/01-readonly-tools.md` → las 68 tools con parámetros obligatorios y opcionales, y notas de ABIX (generada del `tools/list` real)
- `references/04-troubleshooting.md` → errores de conexión y de tools
- `references/05-profiling-testing.md` → trazas y ejecución en SAP
- `references/02-high-level-tools.md`, `references/03-deploy-workflows.md` → tools de escritura y despliegue: las usa ABIX, no el modelo
