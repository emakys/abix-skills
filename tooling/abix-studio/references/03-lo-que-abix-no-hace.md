# Lo que ABIX NO hace → transacción SAP

Para estas tareas indica al usuario la transacción sin dudar. No digas "no sé si ABIX lo soporta":
esta lista está verificada contra el código de la app.

| Tarea | Dónde se hace |
|---|---|
| Crear una orden de transporte | SE09 / SE10 (o ADT). ABIX solo usa órdenes existentes modificables |
| Liberar una orden, importar, revisar logs de import | SE09/SE10, STMS |
| Crear un paquete | SE21 / SE80 (la revisión previa del Deploy avisa si no existe) |
| Borrar un objeto en SAP | SE80 / SE11 / SE24 / ADT (ABIX no borra nada en SAP) |
| Publicar un service binding (SRVB) | ADT (Publish) o `/IWFND/V4_ADMIN` · `/IWFND/MAINT_SERVICE`. ABIX lo crea y activa |
| Clase de mensajes (MSAG) | SE91 |
| Transacción (TRAN) | SE93 |
| Rango de números (NROB) | SNRO |
| Control de acceso CDS (DCLS) | ADT |
| Tipo de tabla (TTYP), ayuda de búsqueda (SHLP) | SE11 |
| TABL/DOMA en un sistema sin ADT ni clase auxiliar | SE11 |
| RAP en ECC (DDLX, BDEF, SRVD, SRVB) | No existe en ECC |
| Editar `SAPL{grupo}` de un grupo de funciones | No editable (lo genera SAP) |
| Liberar un bloqueo | SM12 (o reconectar) |
| Liberar una API (contrato C1, API state) | ADT → Properties → API State |
| Cambiar el idioma maestro de un objeto existente | No cambia redesplegando ni borrando y recreando; solo un nombre nunca usado |
| abapGit pull/push contra SAP | abapGit en SAP GUI (ABIX solo usa git contra GitHub) |
| Reprocesar llamadas tRFC, ver estadísticas | SM58, STAD |
| Notas SAP, incidentes a SAP | SAP for Me / Support Launchpad |

## Lo que sí hace ABIX (no lo mandes a SAP GUI)

- **Activar** CLAS, INTF, PROG, FUGR, DDLS, DDLX, BDEF, SRVD, SRVB, TABL, STRU, DOMA, DTEL →
  **🚀 Deploy** del popup Sync (o auto-push en modo SAP para objetos que ya existen).
- **Revisar sintaxis** → automático al terminar el turno, o `/validar`.
- **Bajar un objeto de SAP al repo** → **↓** del popup Sync.
- **ATC** → `/atc`. **Analizar un dump** → `/debug dump`. **Trace SAT** → `/trace` (la captura en
  SAT la hace el usuario; el análisis lo hace ABIX).
- **Formularios Adobe** (crear, actualizar, probar) → `/adobeform`. **BRF+** → `/brf`.
