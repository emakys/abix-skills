# Archivos del workspace y recorrido

Un workspace es una carpeta `src/{ws}/` del repo. Los objetos ABAP van en la **raíz** de esa
carpeta con la convención de archivos de abapGit (par fuente + `.xml`); ABIX solo lista la raíz.

| Archivo | Quién lo escribe | Para qué |
|---|---|---|
| `especificacion-funcional.md` | Modo Functional | El QUÉ de negocio: contexto, BPD, Fit-Gap, especificación funcional |
| `fuente-de-verdad.md` | `/analisis` (o el modelo, con Edit, al cerrar decisiones) | El CÓMO técnico. Si existe, léelo antes de diseñar; los `[PENDIENTE…]` bloquean `/pipeline` y `/etecnica` |
| `pipeline-{ws}.md` | `/pipeline` | Plan con pasos ⬜/🔄/✅ |
| `trace-plan-{ws}.md`, `trace-{objeto}-{fecha}.md` | `/trace` | Receta SAT y diagnóstico |
| `debug-dump-{fecha}.md`, `debug-harness-{ws}.clas.abap` | `/debug` | Análisis de dump; clase de prueba |
| `especificacion-tecnica-{ws}.md` | `/etecnica` | ET de entrega para otro desarrollador |
| `documentacion-{ws}.md` | `/documentar` | Entregable final con reconciliación |
| `{nombre}.enriquecido.md` | `/convertir` (o `/analisis`) | Documento convertido |
| `{form}.sfpf.json/.xdp`, `*.preview.pdf`, `*.runtime.pdf` | `/adobeform` | Formulario y pruebas |
| `{app}.brf.json/.md/.xlsx`, `*.brf.diff.md` | `/brf` | Reglas BRF+ |
| `_atc/atc-{ws}.md` | `/atc` | Informe ATC |
| `_docs/{nombre}/` | `/convertir` | Originales y sus imágenes |
| `_versions/` | Versiones (Git) y `/etecnica` | Copias y respaldos |
| `*.enriched.md` | ✨ Enriquecer con IA (Archivos) | Versión enriquecida de un `.md` |

No uses esos nombres para análisis que hagas por tu cuenta: si el usuario corre el comando, los pisa.

## Recorrido de un desarrollo

1. **Functional** → `especificacion-funcional.md` (el QUÉ).
2. Si el requerimiento llega en Word/PDF/Excel → `/convertir` (o directo `/analisis`, que convierte solo).
3. **`/analisis`** → `fuente-de-verdad.md` (el CÓMO). Resolver los `[PENDIENTE…]`.
4. **`/pipeline`** → plan; refinarlo en el chat; **Ejecutar Pipeline ▶**. El Check de sintaxis
   corre solo al terminar cada turno.
5. Popup **Sync → 🚀 Deploy** (paquete y orden del workspace).
6. **`/validar`** si hubo cambios con SAP desconectado o errores.
7. **`/atc`** antes de liberar la orden; corregir, desplegar y repetir.
8. **`/documentar`** (entregable final) o **`/etecnica`** (si otro equipo construye).

Diagnóstico en cualquier momento: `/debug dump`, `/trace`, `/debug vivo`, `/debug <objetivo>`.
