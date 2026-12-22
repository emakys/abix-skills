# Comandos del chat de ABIX

Los escribe el usuario en el chat. Son 11; no hay otros. Todos funcionan aunque el toggle esté
en Architect. No reciben skills: el prompt de cada comando es autosuficiente.

## Índice
- [/convertir](#convertir) · [/analisis](#analisis) · [/pipeline](#pipeline) · [/validar](#validar) · [/atc](#atc)
- [/trace](#trace) · [/debug](#debug) · [/etecnica](#etecnica) · [/documentar](#documentar)
- [/adobeform](#adobeform) · [/brf](#brf) · [Prompts que manda la app](#prompts-que-manda-la-app)

Requisito común: un **workspace activo**. `{ws}` = carpeta del workspace en `src/`.

## /convertir
`/convertir <ruta o nombre del .docx/.pdf/.xlsx> [sin-ia]`
- Convierte por código (sin turno del modelo) a `src/{ws}/{nombre}.enriquecido.md`: títulos, tablas,
  casillas; Excel = una tabla por hoja; imágenes en `_docs/{nombre}/media/` transcritas por IA
  (bloques 📷 "validar"). `sin-ia` no transcribe imágenes.
- El original se mueve a `_docs/{nombre}/` si estaba en el workspace, o se copia si venía de afuera.
- En PDF las tablas se degradan: si existe el Word, preferirlo.
- **Sugerir cuando:** el usuario pasa un documento para leerlo o revisarlo.

## /analisis
`/analisis [ruta o nombre] [instrucciones]`
- Con documento: 5 pasos (entidades → objetos → modelo → flujo → especificación) y hasta 2 intentos
  de resolver pendientes → `src/{ws}/fuente-de-verdad.md`. Word, PDF y Excel los convierte solo.
- Sin documento: arma la fuente de verdad desde el historial del chat.
- **Sugerir cuando:** trae un GAP, una especificación funcional o un requerimiento para diseñar.

## /pipeline
`/pipeline [forzar] [instrucciones]`
- Lee `fuente-de-verdad.md` (si no existe, usa el historial). Si tiene `[PENDIENTE…]` no planifica
  salvo `forzar`.
- Escribe `pipeline-{ws}.md` solo si el plan trae pasos `### ⬜ Paso N — …`. Mientras el plan está
  listo, el chat lo refina (Edit) sin crear objetos.
- Botón **Ejecutar Pipeline ▶**: desarrolla todos los pasos de corrido en el repo (no en SAP).
- Pasos de formulario o BRF+ quedan 🧩 con botón **Construir Paso N — … ▶** (lanza `/adobeform`
  o `/brf crear`).
- **Sugerir cuando:** hay que construir varios objetos de un diseño ya cerrado.

## /validar
`/validar` (objetos modificados en git) · `/validar todo` (todo el workspace) · `/validar todo VARIANTE` → es `/atc`
- Requiere SAP conectado y acceso de **escritura** (readWrite) en la conexión.
- Corre el Check de sintaxis de SAP con la fuente local, **sin grabar**, y el modelo corrige.
  **No sube ni activa** nada, en ningún modo. Al final recuerda `/atc`.
- **Sugerir cuando:** hay errores de sintaxis, o el usuario quiere revisar antes de desplegar, o
  hubo cambios con SAP desconectado.

## /atc
`/atc [VARIANTE]`
- Requiere SAP conectado. **No** corre con conexión JWT/BTP (solo Basic) ni en un mandante
  productivo. Sin variante usa la por defecto del sistema (`/atc ABAP_CLOUD_READINESS` para
  preparación a ABAP Cloud).
- Solo analiza los objetos del workspace iguales a lo activo en SAP (el ATC ve lo activo: tras
  corregir, desplegar y repetir).
- Escribe `_atc/atc-{ws}.md` (por API, con nivel A-D y sucesora). Botón **Proponer corrección ▶**:
  el modelo propone; el usuario elige qué aplicar.
- **Sugerir cuando:** cierre del desarrollo, antes de liberar la orden, clean core.

## /trace
`/trace <objetivo>`
- Requiere SAP conectado. El modelo resuelve el objeto y propone una receta de captura SAT →
  `trace-plan-{ws}.md` (solo si la respuesta trae "Objeto resuelto" y "Preset elegido").
- El usuario captura en SAT; botón **Analizar Trace ▶** lee el profiler (solo lectura) →
  `trace-{objeto}-{AAAAMMDD}.md`.
- **Sugerir cuando:** algo está lento, hay que optimizar con datos, o el usuario ya tiene un trace SAT.

## /debug
Todos los carriles requieren SAP conectado.
- **`/debug`** o **`/debug dump [filtro]`** (alias `dumps`, `st22`): ABIX lee los últimos 15 dumps;
  con filtro que no coincide, lista y no analiza. El modelo escribe `debug-dump-{fecha}.md`. Solo lectura.
  **Sugerir cuando:** el usuario pega o menciona un dump.
- **`/debug vivo <pregunta>`** (alias `live`, `derivacion`): el modelo propone breakpoints; botón
  **Capturar ejecución ▶** los registra, el usuario dispara la transacción en el navegador (WebGUI) y
  el modelo analiza los valores. No escribe en SAP. **Sugerir cuando:** "¿por qué el estándar toma
  o deriva este valor?".
- **`/debug <objetivo>`**: requiere acceso de escritura y sistema modificable (no productivo, no
  cerrado). El modelo escribe una clase de prueba local `debug-harness-{ws}.clas.abap`; botón
  **Ejecutar en SAP ▶**: ABIX la crea como `ZCL_ABIX_DBG_*` en `$TMP`, la activa y la ejecuta.
  **Sugerir cuando:** hay que reproducir un cálculo propio con datos. Si el sistema no lo permite,
  ABIX sugiere `vivo`, `dump` o `/trace`.

## /etecnica
`/etecnica [borrador] [esqueleto] [sin-sap] [instrucciones]` (modificadores al inicio, en cualquier orden)
- Requiere `fuente-de-verdad.md` (si falta, sugiere `/analisis`) y SAP conectado salvo `sin-sap`.
  Con pendientes no genera salvo `borrador` (cada pendiente queda como supuesto S-n).
- Escribe `especificacion-tecnica-{ws}.md` para un desarrollador que no usa ABIX, verificando en SAP
  nombres, campos y firmas; respalda la versión anterior en `_versions/`. `esqueleto` agrega un anexo
  con definiciones para copiar y pegar.
- **Sugerir cuando:** hay que entregar una especificación técnica a otro equipo.

## /documentar
`/documentar [instrucciones]`
- Cruza especificación funcional, fuente de verdad, plan y ET (opcionales) contra los objetos reales
  del repo → `documentacion-{ws}.md` (con "Objetos entregados" y "Reconciliación").
- **Sugerir cuando:** entregable final, documentar lo hecho.

## /adobeform
`/adobeform <descripción>` · `/adobeform desplegar [form]` · `/adobeform prevalidar [form]`
- Sin texto toma el formulario de la sección *Formularios (Adobe Forms)* de `fuente-de-verdad.md`.
- El modelo escribe `{form}.sfpf.json` + `{form}.sfpf.xdp`. Botones:
  **Pre-validar diseño ▶** (render con ADS mediante clases auxiliares en `$TMP` → `{form}.preview.pdf`) y
  **Desplegar y probar ▶** (crea o actualiza el formulario sin la transacción SFP en el paquete y la
  orden del workspace; si el paquete es transportable y no hay orden, aborta → `{form}.runtime.pdf`).
- Escritura: SAP conectado, acceso de escritura y sistema modificable. Requiere ADS funcionando.
- `desplegar` y `prevalidar` corren sin turno del modelo.

## /brf
`/brf` o `/brf ayuda` = ayuda · texto libre sin subcomando = `crear`
- `leer <app|función|patrón*>`: reconstruye por SQL → `{app}.brf.json` + `{app}.brf.md`; con `*` lista.
- `diagnosticar <OBJETO> <documento>`: qué salida (OPD) decidieron las reglas y por qué. Solo lectura.
- `crear [texto]` (sin texto: sección *Reglas BRF+* de la fuente de verdad) · `modificar <app> <cambio>`:
  escriben `{app}.brf.json` con casos de prueba. Botones **Simular ▶** (en memoria, clase en `$TMP`,
  no graba en BRF+) y **Desplegar ▶** (paquete y orden del workspace; valida orden W/K según el
  almacenamiento; rechaza apps de sistema de SAP).
- `comparar <app>`: foto de otro sistema vs el conectado → `{app}.brf.diff.md`.
- `excel exportar [app]` → `{app}.brf.xlsx` · `excel importar <xlsx> [app]` → actualiza el `.brf.json` (no toca SAP).
- `crear` y `excel` funcionan sin SAP; el resto lo requiere.
- ⚠️ En tablas de decisión *multiple match* (OPD) no gana la primera fila.

## /drc
SAP DRC (reportes estatutarios del framework SRF, eDocument). **Solo lectura**, cualquier S/4HANA, incluido
productivo. `/drc` o `/drc ayuda` = ayuda. Requiere SAP conectado y workspace activo. ABIX lee por SQL, el
modelo interpreta y **ABIX guarda el informe** en `src/{ws}/_drc/` (respuesta + anexo con los datos leídos):
- `estado [país|reporte|entidad] [desde AAAA-MM-DD]`: ejecuciones por reporte y estado, las que tienen
  problema, resumen de eDocuments → `_drc/estado-{fecha}[-alcance].md`.
- `diagnosticar <reporte> [ejecución]`: sin número, la última con problema; log con textos (los hitos que SAP
  marca como error vienen señalados como informativos), parámetros, definición, customizing DIAN si es
  `CO_*` → `_drc/diagnostico-{reporte}-{ejecución}.md`.
- `reporte <ID> [pregunta]`: consultas CDS, documentos, esquema y mapeo; el modelo lee las CDS para rastrear
  un campo → `_drc/reporte-{id}.md`.
- `config [sociedad]`: entidades de reporting, activación de eDocument; Colombia: resoluciones DIAN (vencidas
  o por vencer), rangos, contingencia, `DIAN_C_FORMATS` → `_drc/config-{fecha}[-sociedad].md`.
- `badi <BAdI> [país] <necesidad>` (solo BAdIs `EDOC*`/`EDOCUMENT*`/`SRF*`): ABIX lee la interfaz real, filtros e
  implementaciones; el modelo escribe la clase en el repo; un gate por código revisa que implemente la interfaz
  exacta → `_drc/se19-{badi}[-país].md`. El usuario despliega la clase con **🚀 Deploy** y crea la implementación
  en **SE19** (ABIX no crea ENHO).
- `estado` y `config` se pueden programar como paso de una **Tarea** (monitor de cumplimiento).
- No escribe en SAP (`badi` solo escribe la clase en el repo); no cambia definiciones de reportes (apps Fiori de
  DRC) ni crea implementaciones de BAdI (SE19). Detalle técnico: skill `sap-drc`.

## Prompts que manda la app
Estos mensajes los envía ABIX como si fueran del usuario; no los escribió la persona:
`[MODO EJECUCIÓN ACTIVADO …]` (Architect → **Ejecutar Plan ▶**, pasa a modo Chat),
`[MODO EJECUCION DE PIPELINE …]`, `[MODO ANÁLISIS DE TRACE …]`, los de revisión tras Ejecutar en
SAP / Pre-validar / Desplegar / Simular / Proponer corrección, los turnos de corrección del Check de
sintaxis, y las Tareas programadas (que lanzan `/analisis`, `/pipeline`, `/validar`, `/trace`, `/drc`).
Los accesos rápidos del Dashboard y del chat solo cargan un texto en el cuadro de entrada.
