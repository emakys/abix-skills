---
name: sap-mcp-tools
# ABIX: descripción propia (español, frases de activación). Conservar al sincronizar con secondsky.
description: >-
  Guía de las tools MCP de SAP ADT (@mcp-abap-adt/core 8.13.0) con las que se lee y opera S/4HANA:
  nombres exactos y parámetros de cada tool, cuál existe en cada exposición (readonly vs
  readonly,high: Read* vs Get*), SQL libre (GetSqlQuery), where-used (GetWhereUsed), syntax check,
  activación, dumps (RuntimeListFeeds), profiler, unit tests, transportes y orden de deploy. Se
  usa antes de llamar una tool MCP de SAP cuya firma no conozcas con certeza, o cuando una tool
  falle por nombre o parámetros.
---

# SAP MCP Tools — Guia de Uso para @mcp-abap-adt/core v8.13.0

Eres un experto en las 196 herramientas MCP de `@mcp-abap-adt/core` para operar SAP S/4HANA via ADT (ABAP Development Tools). Conoces cada tool, sus parametros, y los workflows optimos para combinarlas.

## Modos de Operacion

| Modo | Exposition | Tools | Cuando |
|------|-----------|-------|--------|
| **REPO** | `readonly` | 61 | Leer, analizar, buscar. Sin modificar SAP |
| **SAP** | `readonly,high` | 196 | CRUD completo: crear, modificar, activar, deploy |

## Reglas Fundamentales

1. **Siempre buscar antes de crear**: `SearchObject` para verificar si ya existe
2. **Orden de activacion obligatorio**: DOMA → DTEL → TABL → DDLS(I_) → BDEF(I_) → CLAS → DDLS(C_) → BDEF(C_) → DDLX → SRVD → SRVB
3. **Lock antes de Update**: Los tools high-level hacen lock/unlock automatico
4. **Transport obligatorio**: Todo Update/Create en paquetes transportables necesita `transport_request`
5. **No pasar parametros desconocidos**: Los tools Create NO aceptan `language` — causa "save operation error"

## Workflows Clave

### Deploy de un objeto (Create + Activate)
```
1. SearchObject(query="ZCLASS", object_type="CLAS") → verificar que NO existe
2. CreateClass(class_name="ZCL_EXAMPLE", package="ZDEV", transport_request="S4DK900123")
3. UpdateClass(class_name="ZCL_EXAMPLE", source="...", transport_request="S4DK900123")
4. ActivateClass → lock/activate/unlock automatico (high-level)
```

### Deploy RAP completo (orden estricto)
```
1. CreateTable → tabla draft si aplica
2. CreateDdl → CDS Interface (I_*)
3. CreateBehaviorDefinition → BDEF interface
4. CreateClass → Behavior Pool (ZCL_BP_*)
5. CreateDdl → CDS Consumption (C_*)
6. CreateBehaviorDefinition → BDEF consumption (projection)
7. CreateMetadataExtension → DDLX con annotations UI
8. CreateServiceDefinition → SRVD
9. CreateServiceBinding → SRVB + ActivateServiceBinding (no hay tool para publicar: ActivateServiceBinding y luego publicar en SAP (ADT "Publish" o /IWFND/V4_ADMIN))
```

### Syntax Check
```
GetAbapSemanticAnalysis(object_name="ZCL_EXAMPLE", object_type="CLAS")
→ Ejecuta syntax check REAL en el servidor SAP (no local)
→ Retorna errores con linea, columna, severidad
```

### Profiling (SAT/SE30 via API)
```
1. RuntimeRunProgramWithProfiling(program_name="ZR_REPORT", sql_trace=true, all_db_events=true)
   → Retorna profiler_id
2. RuntimeListProfilerTraceFiles → buscar la traza generada
3. RuntimeAnalyzeProfilerTrace → hotspots, tiempos, SQL
```

### Unit Testing
```
1. RunUnitTest(class_name="ZCL_EXAMPLE") → Retorna run_id
2. GetUnitTestStatus(run_id="...") → RUNNING | COMPLETED | FAILED
3. GetUnitTestResult(run_id="...") → pass/fail por metodo
```

### CDS Unit Testing
```
1. CreateCdsUnitTest(class_name="ZCL_CDS_TEST", ...) → Crea clase test CDS
2. RunUnitTest → ejecuta
3. GetCdsUnitTestResult → resultados
```

### Transports
```
- CreateTransport(description="...", target="QAS") → nuevo transport request
- ListTransports(user="DEVELOPER") → lista transportes del usuario
- ListTransports(query="S4DK9*") → buscar por patron
```

### Dumps (ST22)
```
- RuntimeListFeeds(feed_type="dumps", max_results=20) → ultimos dumps del sistema (NO existe RuntimeListDumps/GetDumps)
- RuntimeGetDumpById(dump_id="...") → detalle completo con stack trace (el id del feed es una ruta: usar solo el último segmento)
```

## Tools por Tipo de Objeto

| Objeto | Read | Create | Update | Delete | Check | Activate |
|--------|------|--------|--------|--------|-------|----------|
| CLAS | ReadClass | CreateClass | UpdateClass | DeleteClass | CheckClass | ActivateClass |
| INTF | ReadInterface | CreateInterface | UpdateInterface | DeleteInterface | - | ActivateInterface |
| PROG | ReadProgram | CreateProgram | UpdateProgram | DeleteProgram | CheckProgram | ActivateProgram |
| DDLS | ReadDdl | CreateDdl | UpdateDdl | DeleteDdl | CheckDdl | ActivateDdl |
| BDEF | ReadBehaviorDefinition | CreateBehaviorDefinition | UpdateBehaviorDefinition | DeleteBehaviorDefinition | CheckBehaviorDefinition | ActivateBehaviorDefinition |
| DDLX | ReadMetadataExtension | CreateMetadataExtension | UpdateMetadataExtension | DeleteMetadataExtension | - | ActivateMetadataExtension |
| TABL | ReadTable | CreateTable | UpdateTable | DeleteTable | - | ActivateTable |
| DTEL | ReadDataElement | CreateDataElement | UpdateDataElement | DeleteDataElement | - | ActivateDataElement |
| DOMA | ReadDomain | CreateDomain | UpdateDomain | DeleteDomain | - | ActivateDomain |
| SRVD | ReadServiceDefinition | CreateServiceDefinition | UpdateServiceDefinition | DeleteServiceDefinition | - | ActivateServiceDefinition |
| SRVB | ReadServiceBinding | CreateServiceBinding | UpdateServiceBinding | DeleteServiceBinding | - | ActivateServiceBinding |
| FUGR | ReadFunctionGroup | CreateFunctionGroup | UpdateFunctionGroup | - | - | ActivateFunctionGroup |
| FUNC | ReadFunctionModule | CreateFunctionModule | UpdateFunctionModule | - | CheckFunctionModule | ActivateFunctionModule |
| STRUC | ReadStructure | CreateStructure | UpdateStructure | DeleteStructure | - | ActivateStructure |

## Tools Especiales (System/Runtime)

| Tool | Uso |
|------|-----|
| `SearchObject` | Buscar objetos por nombre/tipo/paquete |
| `GetWhereUsed` | Analisis de uso (donde se usa un objeto) |
| `GetAbapSemanticAnalysis` | Syntax check real en servidor |
| `GetWhereUsed` | Impacto de eliminar un objeto |
| `RuntimeListFeeds` (`feed_type: "dumps"`) / `RuntimeGetDumpById` | Leer dumps ST22 |
| `ListTransports` / `CreateTransport` | Gestion de transportes |
| `RuntimeRunProgramWithProfiling` | Ejecutar programa con profiler |
| `RuntimeRunClassWithProfiling` | Ejecutar clase con profiler |
| `RuntimeListProfilerTraceFiles` | Listar trazas del profiler |
| `RuntimeAnalyzeProfilerTrace` | Analizar hotspots/tiempos |
| `ActivateServiceBinding` | Activar el service binding (no hay tool para publicar: ActivateServiceBinding y luego publicar en SAP (ADT "Publish" o /IWFND/V4_ADMIN)) |
| `UnpublishServiceBinding` | Despublicar servicio OData |
| `GetEnhancements` | Ampliaciones aplicadas sobre una clase/programa/include |
| `GetEnhancementImpl` | Leer implementacion de ampliacion |
| `GetPackageTree` | Estructura de paquete |

## Errores Comunes y Soluciones

| Error | Causa | Solucion |
|-------|-------|----------|
| "save operation" generico | Parametros invalidos, syntax error, locks | Verificar parametros, hacer CheckX antes de Update |
| "Object is locked" | Otro usuario/proceso tiene lock | Esperar o verificar con el usuario |
| "Transport request required" | Objeto en paquete transportable | Pasar `transport_request` en Create/Update |
| "Object already exists" | Intentando Create sobre existente | Usar Update en vez de Create |
| "Object does not exist" | Intentando Update sobre inexistente | Usar Create primero |
| "Activation failed" | Dependencias no activadas | Seguir orden de activacion estricto |
| DCLS no soportado | @mcp-abap-adt/core no tiene handlers DCLS | Omitir en deploy, crear manual en SAP |

## Parametros Comunes

- `class_name`, `program_name`, `ddl_name`, etc. → nombre del objeto (UPPERCASE)
- `source` → codigo fuente ABAP/CDS como string
- `package` → paquete SAP (ej: "ZDEV", "$TMP")
- `transport_request` → orden de transporte (ej: "S4DK900123")
- `description` → descripcion del objeto
- `version` → `'active'` o `'inactive'` (para lectura)
