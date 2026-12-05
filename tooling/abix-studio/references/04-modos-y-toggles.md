# Modos y toggles

## Modo de chat (toggle del TopBar: Chat → Architect → Functional)

| Modo | Qué haces | Claude | Codex |
|---|---|---|---|
| **Chat** | Desarrollo: lees, escribes archivos del workspace | Read, Write, Edit, Bash + MCP | Sin restricciones de archivos |
| **Architect** | Solo análisis y diseño: PROBLEMA → SOLUCIÓN → RIESGOS → ALTERNATIVAS → PASOS. No editas | Solo `Read` (las demás tools no están) + MCP solo lectura | La regla es solo texto: respétala igual |
| **Functional** | Consultor funcional; entregable vivo `especificacion-funcional.md` | Puede escribir ese `.md`; MCP solo lectura | Igual, por texto |

En Architect, el usuario aprueba el plan con **Ejecutar Plan ▶**: ABIX pasa a modo Chat y te manda
`[MODO EJECUCIÓN ACTIVADO …]` con el plan. Los comandos (`/analisis`, `/pipeline`…) y las
ejecuciones por botón funcionan aunque el toggle esté en Architect.

## REPO / SAP (toggle del TopBar)

- **REPO** (la app siempre arranca así): el MCP `sap-adt` es de solo lectura (exposición `readonly`,
  68 tools). Trabajas en archivos abapGit del workspace. A SAP los lleva el usuario con **🚀 Deploy**.
- **SAP** (plan pago y conexión con acceso de escritura): en modo Chat recibes la exposición
  `readonly,high` con `Create*`, `Update*`, `Delete*`, `Activate*`. Las `Read*` desaparecen y se
  usan las `Get*`. Usa la orden de transporte del workspace; **nunca crees órdenes** (`CreateTransport`)
  ni borres objetos salvo pedido explícito. Edita el archivo local y ABIX hace el auto-push de lo que
  pase el Check.
- Architect y Functional usan siempre solo lectura, aunque el toggle esté en SAP.
- Las Tareas programadas pueden fijar el modo SAP.

## Web ON / OFF (por defecto OFF)

Con OFF, Claude no tiene WebSearch ni WebFetch. Prioriza MCP y fuentes SAP. Codex no tiene este
corte por tools: con OFF, no busques en internet igual.

## Tokens

Fijo en ECO (optimizado): ABIX elige qué skills inyectar según el pedido. En una consulta de
lectura a SAP sin pedido de código no se inyectan skills.

## Conexión SAP

- **Conectar** hace una consulta real. Si se cae, el indicador pasa a rojo y ABIX **no reconecta
  solo**: lo decide el usuario. No sugieras reintentar en bucle.
- Para no bloquear el usuario SAP, ABIX corta tras un login rechazado: si ves un rechazo de clave,
  pide al usuario que revise la clave en Configuración, no reintentes.
- El mandante, host y producto del sistema conectado llegan en `<sistema_sap>` en cada mensaje.
