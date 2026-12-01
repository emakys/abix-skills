# Tools MCP de la exposición readonly (68) — @mcp-abap-adt/core 8.13.0

<!-- abix:toc -->
## Contents

- Lectura de objetos (Read: la fuente viene en source_code)
- Búsqueda y navegación del repositorio
- Datos y diccionario
- Uso, ampliaciones, transacciones, transportes y versiones
- Runtime: dumps, logs, profiler y ejecución
- Análisis de código y sesión
<!-- /abix:toc -->

<!-- Generado por evals/gen-mcp-readonly-reference.mjs desde el tools/list real. No editar a mano: re-ejecutar. -->

Son las únicas tools que tiene el modelo en ABIX (Deploy Mode fijo en REPO → `--exposition=readonly`).
Nombre completo: Claude Code `mcp__sap-adt__<Tool>`; Codex `mcp__sap_adt__<Tool>`.

## Lectura de objetos (`Read*`: la fuente viene en `source_code`)

| Tool | Obligatorios | Opcionales | Nota ABIX |
|---|---|---|---|
| `ReadBehaviorDefinition` | `behavior_definition_name` | version |  |
| `ReadBehaviorImplementation` | `behavior_implementation_name` | version |  |
| `ReadClass` | `class_name` | version |  |
| `ReadDataElement` | `data_element_name` | version |  |
| `ReadDdl` | `ddl_name` | version |  |
| `ReadDomain` | `domain_name` | version |  |
| `ReadFunctionGroup` | `function_group_name` | version |  |
| `ReadFunctionInclude` | `function_group_name`, `include_name` | version |  |
| `ReadFunctionModule` | `function_module_name`, `function_group_name` | version |  |
| `ReadInterface` | `interface_name` | version |  |
| `ReadMessageClass` | `message_class_name` | — |  |
| `ReadMessageClassMessage` | `message_class_name`, `msgno` | — |  |
| `ReadMetadataExtension` | `metadata_extension_name` | version |  |
| `ReadPackage` | `package_name` | version |  |
| `ReadProgram` | `program_name` | version | Solo programas principales; un include se lee con `GetInclude`. |
| `ReadServiceBinding` | `service_binding_name` | — |  |
| `ReadServiceDefinition` | `service_definition_name` | version |  |
| `ReadStructure` | `structure_name` | version |  |
| `ReadTable` | `table_name` | version |  |

## Búsqueda y navegación del repositorio

| Tool | Obligatorios | Opcionales | Nota ABIX |
|---|---|---|---|
| `DescribeByList` | `objects` | — |  |
| `GetAdtTypes` | — | validate_type |  |
| `GetIncludesList` | `object_name`, `object_type` | detailed, timeout |  |
| `GetNodeStructureLow` | `parent_type`, `parent_name` | node_id, with_short_descriptions, session_id, session_state |  |
| `GetObjectInfo` | `parent_type`, `parent_name` | maxDepth, enrich |  |
| `GetObjectNodeFromCache` | `object_type`, `object_name`, `tech_name` | — |  |
| `GetObjectsByType` | `parent_name`, `parent_tech_name`, `parent_type`, `node_id` | format, with_short_descriptions |  |
| `GetObjectsList` | `parent_name`, `parent_tech_name`, `parent_type` | with_short_descriptions |  |
| `GetObjectStructure` | `objecttype`, `objectname` | — |  |
| `GetObjectStructureLow` | `object_type`, `object_name` | session_id, session_state |  |
| `GetObjectVersionDiff` | `object_type`, `content_uri_from`, `content_uri_to` | — |  |
| `GetObjectVersions` | `object_type`, `object_name` | function_group_name |  |
| `GetObjectVersionSource` | `object_type`, `content_uri` | — |  |
| `GetPackageContents` | `package_name` | include_subpackages, max_depth, include_descriptions |  |
| `GetPackageTree` | `package_name` | include_subpackages, max_depth, include_descriptions, debug |  |
| `GetStructuresList` | `structure_name` | version, include_extensions, timeout |  |
| `GetVirtualFoldersLow` | — | object_search_pattern, preselection, facet_order, with_versions, … |  |
| `ListFunctionGroupIncludes` | `function_group_name` | — |  |
| `ListFunctionModules` | `function_group_name` | — |  |
| `SearchObject` | `object_name` | object_type, maxResults |  |
| `SearchSource` | `query`, `packages` | query2, exclude, include_subpackages, object_filter, … | Solo on-premise. |

## Datos y diccionario

| Tool | Obligatorios | Opcionales | Nota ABIX |
|---|---|---|---|
| `GetInclude` | `include_name` | — |  |
| `GetSqlQuery` | `sql_query` | row_number | Una sola línea de ≤200 caracteres con los valores ya puestos; alias `A~CAMPO`. |
| `GetTableContents` | `table_name` | max_rows |  |
| `GetTypeInfo` | `type_name` | include_structure_fallback |  |

## Uso, ampliaciones, transacciones, transportes y versiones

| Tool | Obligatorios | Opcionales | Nota ABIX |
|---|---|---|---|
| `GetEnhancementImpl` | `enhancement_spot`, `enhancement_name` | — |  |
| `GetEnhancements` | `object_name`, `object_type` | — | En ECC 7.50 falla ("No suitable resource found"). |
| `GetEnhancementSpot` | `enhancement_spot` | — |  |
| `GetInactiveObjects` | — | — |  |
| `GetTransaction` | `transaction_name` | — | Responde "Not implemented" en S/4HANA y en ECC: usar SQL sobre `TSTC`. |
| `GetTransport` | `transport_number` | include_objects, include_tasks |  |
| `GetWhereUsed` | `object_name`, `object_type` | enable_all_types, enable_only_types, disable_types | En ECC 7.50 falla ("Error while converting object references"): usar SQL sobre `WBCROSSGT`. |
| `ListTransports` | — | user, modifiable_only |  |

## Runtime: dumps, logs, profiler y ejecución

| Tool | Obligatorios | Opcionales | Nota ABIX |
|---|---|---|---|
| `RuntimeAnalyzeProfilerTrace` | `trace_id_or_uri` | view, top, with_system_events | Corta la conexión en trazas reales: usar `RuntimeGetProfilerTraceData` con `view: "db_accesses"`. |
| `RuntimeCreateProfilerTraceParameters` | `description` | all_misc_abap_statements, all_procedural_units, all_internal_table_events, all_dynpro_events, … | Parte del perfilado por ejecución: preferir el comando /trace. |
| `RuntimeGetDumpById` | `dump_id` | view, response_mode | El id que da `RuntimeListFeeds` es una ruta: pasar solo el último segmento. |
| `RuntimeGetGatewayErrorLog` | — | error_url, user, max_results, from, … |  |
| `RuntimeGetProfilerTraceData` | `trace_id_or_uri`, `view` | with_system_events, id, with_details, auto_drill_down_threshold | Usar `view: "db_accesses"`; la vista `hitlist` corta la conexión. |
| `RuntimeListFeeds` | — | feed_type, user, max_results, from, … | Dumps (ST22): `feed_type: "dumps"`. No existe `RuntimeListDumps`. |
| `RuntimeListProfilerTraceFiles` | — | — |  |
| `RuntimeListSystemMessages` | — | user, max_results, from, to |  |
| `RuntimeRunClass` | `class_name` | profile, description, all_procedural_units, all_misc_abap_statements, … | EJECUTA código en SAP: solo si el usuario lo pide. Devuelve `success: true` aunque falle: el resultado está en el `output`. |
| `RuntimeRunClassWithProfiling` | `class_name` | description, all_procedural_units, all_misc_abap_statements, all_internal_table_events, … | Obsoleta y EJECUTA código: para perfilar, el comando /trace (el usuario captura en SAT). |
| `RuntimeRunProgram` | `program_name` | profile, description, all_procedural_units, all_misc_abap_statements, … | EJECUTA código en SAP: solo si el usuario lo pide. |
| `RuntimeRunProgramWithProfiling` | `program_name` | description, all_procedural_units, all_misc_abap_statements, all_internal_table_events, … | Obsoleta y EJECUTA código: para perfilar, el comando /trace (el usuario captura en SAT). |

## Análisis de código y sesión

| Tool | Obligatorios | Opcionales | Nota ABIX |
|---|---|---|---|
| `GetAbapAST` | `code` | — |  |
| `GetAbapSemanticAnalysis` | `code` | — | Analiza el código que se le pasa (símbolos, tipos); NO es la revisión de sintaxis del servidor. |
| `GetAbapSystemSymbols` | `code` | — |  |
| `GetSession` | — | force_new |  |
