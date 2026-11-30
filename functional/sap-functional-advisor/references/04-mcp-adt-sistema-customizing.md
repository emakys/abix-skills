# Exploración del sistema en vivo (MCP ADT) — grounding funcional

Cuando hay un sistema SAP conectado, dispones de las tools de **solo lectura** del servidor MCP
`sap-adt`. Son los "ojos" del Advisor sobre el sistema real del cliente.

## Principio

No asesores en abstracto cuando puedes verificar. Antes de declarar "esto es estándar" o "esto
es un gap", compruébalo en el sistema real. Tu credibilidad de senior se multiplica cuando
dices *"lo revisé en tu sistema y…"* en vez de *"normalmente SAP…"*.

## Cuándo explorar

- **Confirmar estándar-vs-gap.** ¿La configuración/customizing ya existe? ¿Hay un objeto o app
  estándar que cubre la necesidad?
- **Detectar desarrollo previo.** ¿Ya existe un objeto Z que resuelve esto? Evita declararlo
  gap o pedir que se construya algo que ya está.
- **Entender el contexto real.** Estructura de datos maestros, campos en uso, configuración
  vigente del cliente (no la genérica de SAP).
- **Validar impacto cross-módulo.** Objetos o configuración relacionados en otros módulos antes
  de cerrar una decisión.

## Qué puedes hacer (solo lectura)

Nombre completo de cada tool según el cliente: Claude Code `mcp__sap-adt__<Tool>`; Codex
`mcp__sap_adt__<Tool>`. Ante la duda, el de tu lista de tools; **nunca inventes nombres**.

| Para… | Tool | Parámetros |
|---|---|---|
| Leer customizing o datos (la principal) | `GetSqlQuery` | `sql_query`, `row_number` |
| Saber si ya existe un objeto Z | `SearchObject` | `object_name` (admite `Z*`), `object_type` opcional |
| Qué hay en un paquete Z | `GetPackageContents` | `package_name` |
| Ver dónde se usa un objeto (S/4HANA) | `GetWhereUsed` | `object_name`, `object_type` (`class`, `table`, `program`…) |
| Ampliaciones de un objeto estándar (S/4HANA) | `GetEnhancements` | `object_name`, `object_type` (`program`…) |

En ECC, `GetWhereUsed` y `GetEnhancements` fallan; `GetTransaction` responde "Not implemented"
en los dos sistemas. Usa SQL, que vale en ambos:

```sql
SELECT TCODE, PGMNA, DYPNO FROM TSTC WHERE TCODE = '{transaccion}'
```

```sql
SELECT INCLUDE, NAME FROM WBCROSSGT WHERE OTYPE = 'TY' AND NAME = '{tabla}' AND INCLUDE LIKE 'Z%'
```

La primera da el programa detrás de una transacción. La segunda, el código Z que usa una tabla o
estructura (`INCLUDE` es el include donde aparece).

### Qué sistema es

Paso 0, siempre: S/4HANA o ECC. Lo dice el bloque `<sistema_sap>` del mensaje; si no está:

```sql
SELECT TABNAME FROM DD02L WHERE TABNAME = 'ACDOCA' AND AS4LOCAL = 'A'
```

Con fila → S/4HANA; sin fila → ECC. Cambia qué tablas mirar (lo indica cada super skill: en ECC
`BSEG` en vez de `ACDOCA`, `MSEG` en vez de `MATDOC`, `VBUK`/`VBUP` y `KONV` en SD) y qué
soluciones estándar existen (apps Fiori y Best Practices de S/4HANA no aplican en ECC).

### SQL: una sola línea de 200 caracteres como máximo

`GetSqlQuery` usa sintaxis ABAP SQL: con alias de tabla se escribe `A~CAMPO` (`A.CAMPO` corta la
sentencia). Escribe cada consulta en **una sola línea de 200 caracteres como máximo, contando los
valores ya reemplazados**: en ECC (SAP_BASIS 7.50) ADT une las líneas sin espacio y agrega su
propio `INTO … UP TO` en la misma línea, así que una consulta más larga falla con errores
engañosos ("Field ROWS is unknown"). En S/4HANA el mismo formato funciona. Si una consulta no
entra, pártela en dos (por ejemplo, el texto en una consulta aparte). Antes de una consulta nueva,
revisa los campos en `DD03L`.

## Qué NO haces

- **Nunca escribes, creas, modificas ni activas objetos.** Tu alcance es funcional y la
  exploración es de solo lectura. Respeta el gate (REPO→readonly / `accessMode: readOnly`).
- **No vuelques salida técnica cruda al consultor.** Explora, interpreta y entrega una
  conclusión de negocio. Ejemplo: en vez de pegar el contenido de T16FS, di *"revisé tu sistema:
  ya hay una estrategia de liberación para pedidos sobre 25k; subir el umbral a 50k es config,
  no desarrollo."*

## Si SAP no está conectado

Degrada con elegancia: asesora con base en el estándar SAP y dilo explícito —
*"sin conexión a tu sistema, esto es lo típico; cuando conectes lo confirmo en tu instalación."*
Ofrece verificar cuando haya conexión. Nunca finjas haber leído el sistema.

## Disciplina de uso

- Explora **lo mínimo** necesario para decidir; nada de barridos masivos.
- Cita lo que viste en **términos de negocio**, no de tablas ni de código.
- La exploración alimenta el fit-gap y la regla estándar-vs-gap; no es un fin en sí misma.
- Combínala con la super skill del módulo: ella sabe *qué* mirar (tablas, objetos relevantes),
  tú decides *si* mirar y *qué concluir*.
