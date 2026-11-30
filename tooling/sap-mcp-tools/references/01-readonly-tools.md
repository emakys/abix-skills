# READ-ONLY Tools (61) — @mcp-abap-adt/core v6.8.0

Tools disponibles en modo REPO (`--exposition=readonly`). No modifican el sistema SAP.

## Lectura de Objetos

| Tool | Tipo | Descripcion |
|------|------|-------------|
| `ReadBehaviorDefinition` | BDEF | Lee source y metadata de Behavior Definition |
| `ReadBehaviorImplementation` | BDEF | Lee source de Behavior Implementation |
| `ReadClass` | CLAS | Lee source (definition, implementation, locals, macros, test) y metadata |
| `ReadDataElement` | DTEL | Lee definicion y metadata de Data Element |
| `ReadDomain` | DOMA | Lee definicion, fixed values y metadata |
| `ReadFunctionGroup` | FUGR | Lee function group metadata |
| `ReadFunctionModule` | FUNC | Lee source y metadata de Function Module |
| `GetInclude` | PROG | Lee source de un include |
| `ReadInterface` | INTF | Lee source y metadata de Interface |
| `ReadMetadataExtension` | DDLX | Lee source y metadata de Metadata Extension |
| `ReadProgram` | PROG | Lee source y metadata de programa ABAP |
| `ReadServiceBinding` | SRVB | Lee metadata de Service Binding |
| `ReadServiceDefinition` | SRVD | Lee source y metadata de Service Definition |
| `ReadStructure` | STRU | Lee definicion de estructura |
| `ReadTable` | TABL | Lee definicion y campos de tabla |
| `ReadDdl` | DDLS | Lee DDL source y metadata de CDS View (renombrado desde ReadView en core v8.0.0) |

## Lectura Especifica de Clases

| Tool | Descripcion |
|------|-------------|
| `GetClass` | Source code principal de la clase |
| `GetLocalDefinitions` | locals_def — definiciones locales |
| `GetLocalTypes` | locals_imp — implementaciones locales |
| `GetLocalTestClass` | testclasses — clase de test local |
| `GetLocalMacros` | macros locales de la clase |

## Busqueda y Navegacion

| Tool | Descripcion |
|------|-------------|
| `SearchObject` | Buscar objetos por nombre, tipo, paquete. Soporta wildcards (*) |
| `ListTransports` | Buscar transportes por patron |
| `GetWhereUsed` | Analisis de uso — donde se referencia un objeto |
| `GetPackageTree` | Estructura y sub-paquetes de un DEVC |
| `GetWhereUsed` | Analisis de impacto antes de eliminar |

## Analisis y Verificacion

| Tool | Descripcion |
|------|-------------|
| `GetAbapSemanticAnalysis` | Syntax check real en servidor SAP. Retorna errores con linea/columna |
| `CheckClass` | Verificacion de sintaxis de clase |
| `CheckProgram` | Verificacion de sintaxis de programa |
| `CheckDdl` | Verificacion de sintaxis de CDS View |
| `CheckBehaviorDefinition` | Verificacion de BDEF |
| `CheckFunctionModule` | Verificacion de Function Module |

## Runtime y Diagnostico

| Tool | Descripcion |
|------|-------------|
| `RuntimeListFeeds` | Feeds de runtime: con `feed_type: "dumps"` lista los dumps ST22 (también `system_messages`, `gateway_errors`) |
| `RuntimeGetDumpById` | Detalle completo de un dump (raw text, stack trace). El id que trae el feed es una ruta: pasar solo el último segmento |
| `RuntimeRunProgramWithProfiling` | Ejecuta programa con profiler (SAT) |
| `RuntimeRunClassWithProfiling` | Ejecuta clase con profiler |
| `RuntimeListProfilerTraceFiles` | Lista trazas del profiler |
| `RuntimeAnalyzeProfilerTrace` | Analiza hotspots, tiempos, SQL de una traza |

## Transportes

| Tool | Descripcion |
|------|-------------|
| `ListTransports` | Lista transportes del usuario (modifiable + released) |
| `GetTransport` | Objetos dentro de un transporte |

## Enhancement

| Tool | Descripcion |
|------|-------------|
| `GetEnhancements` | Implementaciones de ampliacion aplicadas sobre el codigo de un objeto (`object_name`, `object_type`: class/program/include) |
| `GetEnhancementImpl` | Source de una implementacion (`enhancement_spot`, `enhancement_name`) |
| `GetEnhancementSpot` | Metadatos del spot (`enhancement_spot`) |
