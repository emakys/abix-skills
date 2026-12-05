# Lo que ABIX hace solo y lo que hace el usuario con un botón

## Después de cada turno (automático)

**Check de sintaxis (check-loop).** Corre en modo Chat con SAP conectado, en REPO si la opción
"validar ABAP" está activa (por defecto sí) y siempre en SAP. No corre en Architect ni Functional.
- ABIX guarda una foto de los archivos ABAP del workspace antes del turno y, al terminar, toma los
  modificados y los nuevos.
- Chequea en SAP, **sin grabar**, solo **CLAS, INTF, DDLS, DDLX y BDEF**. PROG, FUGR, SRVD y el DDIC
  en `.xml` (TABL, DOMA, DTEL, STRU…) no pasan por el Check: se dan por buenos. Revísalos con cuidado.
- Si falla, ABIX te manda un turno de corrección (hasta 2 vueltas; se corta si no cambias el archivo).
- REPO: agrega un reporte "Validación SAP (modo REPO)… No se desplegó".
- SAP: además sube y activa lo que pasó (auto-push).
- SAP desconectado: avisa "N objeto(s) ABAP sin validar… conéctate y ejecuta `/validar`".
- `GetAbapSemanticAnalysis` analiza el texto que le pasas; no es este Check.

**Auto-push (solo modo SAP).** Actualiza y activa con la orden del workspace. **No crea** objetos
nuevos (salvo módulos de función o includes de un grupo existente): lo nuevo va por **🚀 Deploy**.
No sube DCLS, SRVB, TABL, DOMA, DTEL, STRU, MSAG ni TRAN.

**No hay commit de git automático después del turno.**

## Popup Sync (botón Sync del chat, detalle del workspace, o al pasar a modo SAP)

- **🔍** compara cada objeto local con SAP: synced, changed, new, error.
- **🚀 Deploy (N)** / **↑ Deploy** por objeto (solo los `new` o `changed`, con confirmación):
  - Requiere SAP conectado y acceso de escritura.
  - Paquete: el del workspace; si no hay, el de Configuración; si tampoco, `$TMP`.
  - Orden: la del workspace. **Obligatoria si el paquete es transportable.** Solo se puede elegir
    entre órdenes existentes modificables; ABIX no crea órdenes.
  - Antes: ping real a SAP y revisión del lote (paquete existe, orden existe y es modificable y de
    workbench, nombres y largos, dominio de cada elemento de datos, tipos e includes de tablas).
    Un error cancela el lote entero sin tocar SAP.
  - Por objeto: crea el esqueleto si no existe → Check → actualiza la fuente → activa. Manda el
    idioma maestro en cada creación.
  - Orden: DOMA → DTEL → TABL → STRU → DDLS → BDEF → INTF → CLAS → DDLX → SRVD → SRVB → PROG → FUGR.
  - Tipos: CLAS (con includes locales y de test), INTF, PROG (con includes), FUGR (grupo, módulos e
    includes; `SAPL{grupo}` no se edita), DDLS, DDLX, BDEF, SRVD, SRVB (se crea, no se publica),
    TABL, STRU, DOMA, DTEL.
  - ECC (SAP_BASIS 7.50): TABL y DOMA se graban con una clase auxiliar si el sistema no las soporta
    por ADT; RAP (DDLX, BDEF, SRVD, SRVB) queda bloqueado en la revisión previa.
- **↓ Descargar / Sync** SAP → repo (CLAS, INTF, PROG, includes, FUGR, DDLS, DDLX, BDEF, SRVD, SRVB,
  TABL, DOMA, DTEL), seguido de `git add` + commit + push automático ("sync(SAP→local)").
- **Scaffold** (esqueleto local) y **Generar .xml** (completa los `.xml` que faltan).

## Vista Git
Stage & Commit manual · **Push → GitHub** / **Pull ← GitHub**. Pestaña **🕘 Versiones** por
objeto: "Copia" guarda `_versions/{hash}__{archivo}` sin tocar el actual; "Restaurar" lo
sobrescribe con esa versión. No hay push ni pull hacia SAP.

## Vista Archivos
Editor con Ctrl+S · `.md` con vista enriquecida y Mermaid · **⬇ Exportar HTML** (PDF con Ctrl+P en
el navegador) · **✨ Enriquecer con IA** (escribe `*.enriched.md` aparte) · vista previa aproximada
de `.sfpf.xdp` · los PDF se abren con el visor del sistema.

## Workspace
Orden de transporte y paquetes SAP del workspace (los usan Deploy y auto-push). La creación de un
workspace escanea dependencias desde un objeto semilla en el repo local.

## Tareas
Jobs programados: de tipo git (commit + push por workspace) o de chat (abren una sesión y lanzan
comandos; pueden fijar el modo SAP y conectar una sola vez, nunca reintentar si la clave fue rechazada).
