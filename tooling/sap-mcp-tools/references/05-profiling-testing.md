# Trazas, ejecución y tests — cómo se hacen en ABIX

## Contents

- Leer una traza existente (SAT)
- Perfilar un programa: comando /trace
- Ejecutar código en SAP
- Tests unitarios
- Patrón de test ABAP (para escribir en el repo)

## Leer una traza existente (SAT)

Con la exposición readonly, el modelo puede **leer** trazas que ya existen:

```
1. RuntimeListProfilerTraceFiles()                       → trazas disponibles (id/uri, programa, fecha)
2. RuntimeGetProfilerTraceData(trace_id_or_uri: "…",
                               view: "db_accesses")      → accesos a base de datos (tabla, sentencia, tiempos)
```

- **No usar** `RuntimeAnalyzeProfilerTrace` ni `view: "hitlist"`: con trazas reales cortan la conexión
  con SAP (verificado en ABIX con el comando `/trace`).
- `view: "statements"` existe pero puede devolver mucho; empezar por `db_accesses`.

## Perfilar un programa: comando /trace

Perfilar por MCP (`RuntimeRunProgram` con `profile: true`, o las obsoletas
`RuntimeRunProgramWithProfiling` / `RuntimeRunClassWithProfiling`) **ejecuta el programa en SAP**:
en un sistema productivo eso no se hace. En ABIX el camino es el comando `/trace <objetivo>`: arma la
receta de SAT, el usuario captura la traza en SAP y el botón **Analizar Trace ▶** la lee con
`RuntimeGetProfilerTraceData`. Si el usuario pide expresamente perfilar por MCP en un sistema de
desarrollo, los parámetros son los de `RuntimeRunProgram` (`program_name`, `profile: true`,
`sql_trace`, `all_db_events`, `all_procedural_units`…; ver `01-readonly-tools.md`).

## Ejecutar código en SAP

- `RuntimeRunClass(class_name)` ejecuta una clase que implementa `if_oo_adt_classrun` y devuelve su
  salida. Devuelve `success: true` aunque la clase falle: el resultado real está en el `output`.
- `RuntimeRunProgram(program_name)` ejecuta un report.
- Las dos **ejecutan** en el sistema conectado: solo a pedido explícito del usuario. Para depurar con
  una clase auxiliar, el comando `/debug` (ABIX la crea y la ejecuta con un botón).

## Tests unitarios

Las tools de ABAP Unit (`RunUnitTest`, `GetUnitTestResult`, `CreateCdsUnitTest`…) **no están** en la
exposición readonly del modelo. Los tests se escriben en el repo (clase de test local en
`zcl_x.clas.testclasses.abap`, convención abapGit) y se ejecutan en SAP (ADT o SE80) después de
desplegar.

## Patrón de test ABAP (para escribir en el repo)

```abap
" Test básico de creación (RAP)
METHOD test_create.
  " Given
  DATA ls_material TYPE zmat_d.
  ls_material-material_uuid = cl_system_uuid=>create_uuid_x16_static( ).
  ls_material-material_id = 'MAT001'.

  " When
  MODIFY ENTITIES OF zi_material IN LOCAL MODE
    ENTITY Material
      CREATE SET FIELDS WITH VALUE #( ( %cid = 'CID1' %data = ls_material ) )
    MAPPED DATA(mapped)
    FAILED DATA(failed)
    REPORTED DATA(reported).

  " Then
  cl_abap_unit_assert=>assert_initial( failed ).
  cl_abap_unit_assert=>assert_not_initial( mapped-material ).
ENDMETHOD.
```
