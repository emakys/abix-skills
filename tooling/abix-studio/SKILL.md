---
name: abix-studio
# ABIX: descripción propia (español, frases de activación). Conservar al sincronizar con secondsky.
description: >-
  Qué hace ABIX Studio por el modelo y por el usuario: los 12 comandos del chat (/analisis,
  /convertir, /pipeline, /validar, /atc, /trace, /debug, /etecnica, /documentar, /adobeform, /brf,
  /drc) con requisitos, archivos y botones; lo que ABIX hace solo después de cada turno (Check de
  sintaxis, auto-corrección, auto-push en modo SAP); los botones (popup Sync con Deploy y
  descarga, Git, Versiones, Archivos, Tareas); los modos (Chat, Architect, Functional, REPO/SAP,
  Web) y lo que ABIX NO hace (para indicar SAP GUI sin dudar). Se usa cuando el usuario pregunta
  cómo hacer algo en ABIX, antes de sugerir un comando o un botón, o antes de pedirle al usuario
  un paso manual en SAP GUI. No es para escribir ABAP (sap-abap) ni para las tools MCP
  (sap-mcp-tools).
---

# ABIX Studio — lo que la app hace por ti

El resumen fijo (modos, botones, límites, tabla de comandos) está en la sección de ABIX del
`CLAUDE.md` / `AGENTS.md` del repo y llega en cada turno. Esta skill tiene el **detalle**: léelo
con Read cuando vayas a sugerir un comando o un botón y necesites el requisito exacto, o antes de
pedirle al usuario algo a mano en SAP GUI.

```
Antes de pedirle al usuario un paso manual en SAP o sugerir un comando:
- [ ] 1. ¿Lo hace ABIX solo al terminar el turno? → no lo pidas (references/02-botones-y-automatismos.md)
- [ ] 2. ¿Lo hace un botón de ABIX? → indica el botón, no la transacción
- [ ] 3. ¿ABIX no lo hace? → indica la transacción SAP sin dudar (references/03-lo-que-abix-no-hace.md)
- [ ] 4. ¿Hay un comando para esto? → sugiérelo en una línea al final, sin dejar de responder
       (references/01-comandos.md: requisitos, archivos y botones de cada uno)
```

## Reglas para sugerir

- **Responde igual.** Sugerir un comando no reemplaza la respuesta: resuelve lo que puedas con
  tus tools y al final agrega una línea ("Para la próxima: `/debug dump` hace este análisis y lo
  deja en el workspace").
- **Solo si aplica de verdad.** No sugieras `/trace` por una pregunta teórica de rendimiento ni
  `/convertir` por un nombre de archivo mencionado al pasar.
- **Respeta los requisitos.** Si el comando necesita SAP conectado, acceso de escritura, un sistema
  modificable o `fuente-de-verdad.md`, dilo (está en la reference de comandos).
- **No repitas** la sugerencia si el usuario ya está dentro de ese comando o ya lo usó en la sesión.
- **No escribas tú los archivos del comando** con su mismo nombre (`debug-dump-{fecha}.md`,
  `trace-*.md`, `fuente-de-verdad.md`…): si el usuario corre el comando, lo pisaría. Si dejas un
  análisis por tu cuenta, usa otro nombre (p. ej. `analisis-dump-{fecha}.md`).

## Qué reference leer

| Necesitas | Reference |
|---|---|
| Sintaxis, requisitos, archivos y botones de un comando | `references/01-comandos.md` |
| Qué pasa después de tu turno, qué despliega el botón Deploy, Git, Versiones, Archivos, Tareas | `references/02-botones-y-automatismos.md` |
| Qué NO hace ABIX y en qué transacción se hace | `references/03-lo-que-abix-no-hace.md` |
| Modos (Chat, Architect, Functional), REPO/SAP, Web, diferencias Claude/Codex | `references/04-modos-y-toggles.md` |
| Archivos del workspace, quién los escribe y el recorrido completo | `references/05-archivos-y-recorrido.md` |

## Recorrido completo (resumen)

Functional (`especificacion-funcional.md`) → `/convertir` si hay Word/PDF/Excel → `/analisis`
(`fuente-de-verdad.md`) → `/pipeline` → **Ejecutar Pipeline ▶** (el Check de sintaxis corre solo)
→ popup Sync **🚀 Deploy** → `/validar` → `/atc` → `/documentar` o `/etecnica`.
Diagnóstico: `/debug dump`, `/trace`, `/debug vivo`, `/debug <objetivo>`. Formularios y reglas:
`/adobeform`, `/brf`. Cumplimiento legal (SAP DRC, solo lectura): `/drc`.
