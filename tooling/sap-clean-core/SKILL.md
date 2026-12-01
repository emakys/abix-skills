---
name: sap-clean-core
# ABIX: descripción propia (español, frases de activación). Conservar al sincronizar con secondsky.
description: >-
  Clean Core y modelo de extensibilidad A-B-C-D de SAP, y la verificación de si un objeto SAP se
  puede usar desde código ABAP Cloud: estado de liberación (ARS_W_API_STATE, contrato C1),
  sucesores de tablas y vistas no liberadas, repositorio de cloudificación (objectReleaseInfo),
  versión de lenguaje, wrappers y SYCM. Se usa antes de usar una tabla o vista SAP en un objeto
  ABAP Cloud y siempre que SAP diga «The use of … is not permitted». Frases típicas: «¿está
  liberada esta vista?», «¿qué uso en lugar de BSEG/TCURX?», «nivel clean core de esta extensión»,
  «es ABAP Cloud o estándar».
---

# SAP Clean Core — Modelo de Extensibilidad A-B-C-D

Estrategia oficial SAP publicada en agosto 2025. Reemplaza el modelo de 3 tiers (Tier 1/2/3)
con un modelo de 4 niveles más pragmático y gradual.
Fuente oficial: https://sap.github.io/abap-atc-cr-cv-s4hc (Cloudification Repository Viewer)
Repositorio GitHub: https://github.com/SAP/abap-atc-cr-cv-s4hc

---

## 0. Antes de usar un objeto SAP en código ABAP Cloud — verifícalo (ABIX)

```
Antes de usar un objeto SAP o clasificar una extensión:
- [ ] 0. Sistema: S/4HANA 2022+ (SAP_BASIS 7.57+) o BTP admiten ABAP Cloud; S/4HANA anterior o ECC, no
- [ ] 1. Versión de lenguaje del objeto Z (abajo, paso 1): la restricción solo aplica en ABAP Cloud
- [ ] 2. Cada objeto SAP: ¿liberado (C1)? (paso 2) o, sin SAP, el repositorio de cloudificación
- [ ] 3. Nivel de la extensión = el más bajo de lo que usa (sección 2)
```

**ECC:** no existe ABAP for Cloud Development; esta sección no aplica. El modelo A-D sirve ahí para
evaluar el código Z de cara a la migración a S/4HANA (sección 8 y skill `sap-abap-cloud-migration`).

Es el error más repetido en proyectos reales con ABIX: el modelo escribe una vista CDS o una
tabla SAP que **existe** pero **no está liberada**, y SAP rechaza el objeto al hacer el check:
`The use of CDS Entity I_TAXITEM is not permitted` / `The use of Table TCURX is not permitted. Use CDS Entity I_CURRENCY instead`.
Que un objeto exista (TADIR) NO significa que se pueda usar. Verifica ANTES de escribirlo.

**1. ¿El objeto que estás escribiendo es ABAP Cloud?** Solo ahí aplica la restricción.

| Dónde | Campo | Valores |
|---|---|---|
| Clase / programa | `PROGDIR-UCCHECK` (`NAME LIKE 'ZCL_X=%CP'`, `STATE = 'A'`) | vacío o `X` = Standard ABAP (sin restricción) · `5` = ABAP for Cloud Development · `2` = ABAP for Key Users |
| CDS (DDLS) | `DDDDLSRC-ABAP_LANGUAGE_VERSION` (`AS4LOCAL = 'A'`) | mismos valores |
| Repo abapGit | `<ABAP_LANGU_VERSION>` (CLAS) / `<ABAP_LANGUAGE_VERSION>` (DDLS, DCLS) | mismos valores |

**2. ¿Está liberado lo que vas a usar?** Con SAP conectado, una consulta (tool `GetSqlQuery`):

```sql
SELECT OBJECT_TYPE, OBJECT_NAME, COMPATIBILITY_CONTRACT, RELEASE_STATE, USE_IN_KEY_USER_APPS, SUCCESSOR_OBJECT_NAME FROM ARS_W_API_STATE WHERE OBJECT_NAME IN ( 'TCURX', 'I_TAXITEM', 'I_CURRENCY' )
```

- Se puede usar si `RELEASE_STATE = 'RELEASED'` con contrato `C1`. En un objeto de Key User, además `USE_IN_KEY_USER_APPS = 'X'`.
- `NOT_TO_BE_RELEASED` con `SUCCESSOR_OBJECT_NAME` → usa el sucesor (es lo que SAP propone).
- **Sin fila = no liberado para ABAP Cloud.** Ojo con la palabra "liberada": una vista con `@VDM.lifecycle.contract.type: #PUBLIC_LOCAL_API` (p. ej. `I_TAXITEM`) es una API pública **para código Standard ABAP**, y en ADT puede verse como liberada; pero si no tiene estado C1 con *Use in Cloud Development*, un objeto ABAP Cloud la rechaza (`… is not permitted`). Responde siempre distinguiendo los dos usos. Busca una alternativa: `... WHERE OBJECT_TYPE = 'DDLS' AND RELEASE_STATE = 'RELEASED' AND OBJECT_NAME LIKE 'I_LEDGERGROUP%'`.
- El SQL libre de ADT: cada consulta en una sola línea de 200 caracteres como máximo, contando los valores ya reemplazados (en ECC 7.50 una línea más larga falla), con espacios entre los elementos del `IN ( … )`.

Sin SAP conectado: el mismo dato está en `references/objectReleaseInfo_PCELatest.json` (on-premise / Private
Edition) de esta skill. Búscalo por nombre, sin abrir el archivo entero (pesa 12 MB):
`grep -o '"objectKey":"I_TAXITEM"[^}]*' .claude/skills/sap-clean-core/references/objectReleaseInfo_PCELatest.json`.
Si no aparece, no está liberado.

**3. Casos que ya fallaron en proyectos reales** (verificado en S/4HANA 2023 FPS03, 29-nov-2026):

| No liberado (falla en ABAP Cloud) | Usar en su lugar (liberado C1) |
|---|---|
| `TCURX`, `TCURC` | `I_CURRENCY` |
| `BKPF` | `I_JOURNALENTRY` |
| `BSEG` | `I_OPERATIONALACCTGDOCITEM` |
| `LFA1` / `KNA1` | `I_SUPPLIER` / `I_CUSTOMER` |
| `T001` | `I_COMPANYCODE` |
| `SKA1` | `I_GLACCOUNTINCHARTOFACCOUNTS` |
| `ACDOCA` | sin sucesor registrado en ARS; la vista liberada sobre el diario universal es `I_JOURNALENTRYITEM` |
| `I_TAXITEM`, `BSET`, `P_BSET` | `I_OPERATIONALACCTGDOCTAXITEM` (revisa que tenga los campos que necesitas) |
| `I_BPEMAILADDRESS` | `I_ADDRESSEMAILADDRESS_2`, `I_ADDRCURDEFAULTEMAILADDRESS` o `I_BUSPARTEMAILADDRESSTP_3` (este último no sirve en Key User) |
| `I_BUSINESSPARTNERADDRESS` | `I_BUSINESSPARTNERADDRESSTP_3` |
| `I_LEDGERGROUPVH` | `I_LEDGERGROUP` / `I_LEDGERGROUPTEXT` |
| `I_WITHHOLDINGTAXTYPETEXT`, `I_REACCOUNTINGOBJECT` | sin equivalente liberado directo: evalúa `I_WITHHOLDINGTAXCODE` / `I_WITHHOLDINGTAXITEM`, o un wrapper (sección 6) |

La lista de liberados cambia con cada release: ante la duda, consulta el sistema.

---

## 1. Por qué Clean Core

El problema del modelo anterior (3 tiers):
- Clasificación binaria "limpio vs no limpio" — demasiado rígida
- Todo el código classic ABAP era "Tier 3 = sucio", aunque algunos frameworks clásicos
  (ALV, SmartForms, Customer Exits) son estables y no representan riesgo real de upgrade
- No reflejaba la realidad: muchas empresas tienen millones de líneas de ABAP clásico
  que no pueden refactorizar de golpe

El objetivo de Clean Core sigue siendo el mismo: **desacoplar las extensiones del núcleo SAP**
para que los upgrades sean predecibles, seguros y más baratos. El modelo A-D hace ese
objetivo alcanzable de forma incremental.

---

## 2. El modelo A-B-C-D — los 4 niveles

### Nivel A — Totalmente conforme (Clean Core puro)
**Definición:** Solo usa APIs liberadas oficialmente por SAP con contrato de estabilidad formal.

**Dos modalidades:**
- **Side-by-side en BTP:** apps en SAP BTP usando pro-code (ABAP Cloud, Java, JS) o
  low-code (SAP Build Apps, Process Automation). Totalmente desacoplado del sistema ERP.
- **On-stack con ABAP Cloud:** desarrollo dentro de S/4HANA usando lenguaje ABAP for
  Cloud Development — solo puede acceder a Released APIs.

**ATC result:** Sin findings. Pasa limpio CLOUD_READINESS.

**Características:**
- Garantía SAP de estabilidad entre upgrades
- APIs encontradas en SAP Business Accelerator Hub y Cloudification Repository
- Compatible con S/4HANA Cloud Public Edition (máxima portabilidad)
- Sintaxis ABAP restringida: no `SELECT *` en tablas SAP, no acceso a objetos no liberados

**Cuándo usar:** Todos los desarrollos nuevos — esta es la meta.

---

### Nivel B — APIs clásicas documentadas (Conditionally Clean)
**Definición:** Usa Classic APIs — objetos SAP clásicos nominados por expertos SAP como
upgrade-estables, aunque sin contrato formal de estabilidad.

**Incluye (ejemplos):**
- BAPIs documentadas como classic API en el Cloudification Repository
- IDocs estándar SAP
- Customer Exits y Enhancement Spots reconocidos
- ABAP List Viewer (ALV)
- SmartForms, SAPScript (todavía en Nivel B)
- Classic Workflow
- Web Dynpro ABAP

**ATC result:** Mensajes informativos (Priority 3 / info). NO bloquea transport.

**Características:**
- Generalmente upgrade-estables — SAP los gestiona para no romperlos
- No tienen contrato formal, pero sí compromiso de estabilidad por parte de SAP
- Listados en `objectClassifications_SAP.json` en el repositorio GitHub (campo: `classicAPI`)
- Ruta de mejora: buscar Released API equivalente y migrar a Nivel A con el tiempo

**Cuándo usar:** Cuando no hay Released API equivalente disponible, o para código existente
estable que no justifica refactorización inmediata.

---

### Nivel C — Objetos internos SAP (Conditionally Clean con riesgo)
**Definición:** Accede a objetos SAP internos que NO están en el Cloudification Repository
como Released API ni Classic API. Sin garantía de estabilidad.

**Incluye:**
- Acceso directo a tablas transparentes SAP (SELECT sobre MARA, BKPF, etc.) no liberadas
- Clases, function modules, métodos SAP sin clasificación en el repositorio
- Frameworks como TAANA, GOS (Gestión Objeto de Servicio), ADK (archiving), ILM
- Cualquier objeto SAP cuyo estado en el Cloudification Repository sea "internal object"

**ATC result:** Warnings (Priority 2). No siempre bloquea, pero señala riesgo.

**Mecanismo de gestión:** Simplification Database (SDB) — changelog de objetos SAP
que permite saber ANTES de un upgrade si algún objeto usado en código Z va a cambiar.
- Transacción: `SYCM` → Menú Simplification Database → Show Information
- SAP Note: 2241080 (actualización SDB)

**Cuándo usar:** Solo cuando no existe alternativa (Nivel A o B). Debe estar en
un **roadmap de remediación documentado** — no como arquitectura permanente.

---

### Nivel D — No clean core (Non-compliant)
**Definición:** Usa técnicas o objetos explícitamente no recomendados por SAP.

**Incluye:**
- **Modificaciones** a objetos SAP estándar (modificación de programas, includes SAP)
- **Implicit Enhancements** — enhancements insertados en código SAP sin punto explícito
- **Write access a tablas SAP** — UPDATE/INSERT/DELETE sobre tablas del sistema
- Objetos marcados como `noAPI` en el Cloudification Repository
- Acceso a estructuras de datos SAP internas no documentadas

**ATC result:** Errors (Priority 1). Puede **bloquear el transport**.

**Impacto:**
- Alto riesgo de rotura en cada upgrade
- SAP Support no garantiza ayuda cuando falla código Level D
- Genera deuda técnica severa y creciente
- En auditorías RISE with SAP o migración a cloud: bloquea el proceso

**Qué hacer:** Prioridad máxima de remediación. Refactorizar hacia A o B.
Si es imposible a corto plazo: exemption en ATC + governance estricta + timeline de retiro.

---

## 3. Clasificación de objetos en el Cloudification Repository

El repositorio GitHub contiene los archivos JSON con el estado de cada objeto SAP:

### Archivos principales

| Archivo | Aplica para | URL |
|---------|------------|-----|
| `objectReleaseInfoLatest.json` | SAP Cloud ERP (Public) | `https://raw.githubusercontent.com/SAP/abap-atc-cr-cv-s4hc/main/src/objectReleaseInfoLatest.json` |
| `objectReleaseInfo_PCELatest.json` | S/4HANA Cloud Private (último) | `https://raw.githubusercontent.com/SAP/abap-atc-cr-cv-s4hc/main/src/objectReleaseInfo_PCELatest.json` |
| `objectReleaseInfo_PCE2025.json` | S/4HANA PCE release 2025 | `...src/objectReleaseInfo_PCE2025.json` |
| `objectReleaseInfo_PCE2023_3.json` | S/4HANA PCE 2023 FPS03 | `...src/objectReleaseInfo_PCE2023_3.json` |
| `objectClassifications_SAP.json` | Nuevo formato (Note 3565942) | `...src/objectClassifications_SAP.json` |

### Copias locales en esta skill (`references/`, descargadas del repositorio oficial el 31-oct-2026)

| Archivo | Uso | Entradas |
|---------|-----|----------|
| `objectReleaseInfo_PCELatest.json` | **S/4HANA on-premise / Private Edition** — el que corresponde a la mayoría de los proyectos | 45.148 |
| `objectReleaseInfoLatest.json` | SAP Cloud ERP (pública) | 37.030 |
| `objectClassifications_SAP.json` | Clasificación clean core: `classicAPI` (B), `internalAPI` (C con sucesora), `noAPI` (D) | 8.601 |
| `objectClassifications.json` | Formato anterior; ya no existe en el repositorio oficial. No usar | — |

Para buscar un objeto: campo `objectKey` (nombre) + `tadirObject` (tipo); la sucesora está en `successors[]`. Son una **foto**: SAP los actualiza con cada release/feature pack, y se renuevan con esta skill (Skills → Actualizar Skills). ABIX las usa en el comando `/atc` para dar a cada hallazgo ATC su nivel A-D y su sucesora.

### Estados de un objeto en el repositorio

| Estado | Nivel resultante | ATC |
|--------|-----------------|-----|
| **Released API** | A | Sin finding |
| **Classic API** | B | Info (P3) |
| **Internal Object** | C | Warning (P2) |
| **Not to be Released** + successor | C→A (migrar al sucesor) | Warning (P2) |
| **noAPI** | D | Error (P1) |

> Un objeto puede aparecer en múltiples estados simultáneamente. Ejemplo: si aparece
> como Classic API Y Released API → prevalece Released → Nivel A.
> Si aparece Classic API Y Not to be Released → prevalece Classic → Nivel B.

### Viewer interactivo
https://sap.github.io/abap-atc-cr-cv-s4hc — buscar un objeto por nombre y ver su estado
por release (requiere JavaScript en el browser).

---

## 4. ATC — ABAP Test Cockpit

### Variantes de check para Clean Core

| Variante | Uso | Disponible desde |
|----------|-----|-----------------|
| `CLOUD_READINESS` | Check estándar de cloud readiness | Todas las versiones S/4HANA |
| `S4HANA_READINESS` | Detecta patrones ECC obsoletos | S/4HANA on-premise |
| `ABAP_CLEAN_CORE_DEVELOPMENT` | Entornos BTP ABAP | SAP BTP ABAP Env. |
| Custom variant (Clean Core) | Combina checks A/B/C/D | Desde Note 3565942 |

### SAP Notes clave para ATC Clean Core

| Note | Descripción |
|------|-------------|
| **3565942** | Nueva check "Usage of APIs" y "Allowed Enhancement Technologies" — habilita modelo A-D |
| **3449860** | Soporte Classic APIs en ATC check "Usage of Released APIs" |
| **3284711** | ATC Check para repositorio GitHub (Cloudification Repository) |
| **3377462** | Fix error en ATC Check |
| **3507814** | Soporte objetos propios liberados |
| **3582797** | SSL Handshake fix para acceso GitHub desde S/4 |
| **2241080** | Actualización Simplification Database (SYCM) |

### Configurar ATC para S/4HANA PCE (on-premise)
```
1. Implementar Note 3565942 (nueva check)
2. En ADT (Eclipse): ATC → Manage Check Variants → New variant
3. Activar check: "Clean Core" → "Usage of APIs"
4. En atributos del check: URL del JSON según tu release:
   https://raw.githubusercontent.com/SAP/abap-atc-cr-cv-s4hc/main/src/objectReleaseInfo_PCELatest.json
5. Activar check: "Allowed Enhancement Technologies"
6. Ejecutar ATC sobre paquetes de código custom (Z*)
```

### Interpretar resultados ATC → Nivel Clean Core

```
Sin findings       → Nivel A  ✅ Clean core puro
Priority 3 (Info)  → Nivel B  ℹ️ Classic API — monitorear
Priority 2 (Warn)  → Nivel C  ⚠️ Objeto interno — roadmap de remediación
Priority 1 (Error) → Nivel D  ❌ No clean — acción inmediata requerida
```

---

## 5. Estrategia de decisión — qué nivel usar

### Árbol de decisión para código nuevo

```
¿Existe Released API para la funcionalidad?
  SÍ → Nivel A (usar ABAP Cloud / BTP)
  NO ↓
¿Existe Classic API estable en el repositorio?
  SÍ → Nivel B (aceptable con governance)
  NO ↓
¿Es un caso de negocio crítico sin alternativa?
  SÍ → Nivel C temporal + roadmap documentado + monitoreo SYCM
  NO → Rediseñar la solución / esperar API liberada
¿Involucra modificación SAP o write a tabla SAP?
  SÍ → Nivel D → RECHAZAR / buscar alternativa
```

### Principio BTP-First
Antes de escribir cualquier extensión, evaluar:
1. ¿Puede resolverse con Key User Extensibility? (Custom Fields, Business Rules, UI Adaptation)
2. ¿Puede desarrollarse side-by-side en BTP? (SAP Build, CAP, ABAP Cloud en BTP)
3. Si debe ser on-stack: ¿ABAP Cloud con Released APIs? (Nivel A)
4. Si ninguna anterior: Classic APIs (Nivel B) con governance

---

## 6. Wrappers — puente entre ABAP Cloud y APIs clásicas

Cuando una funcionalidad solo existe como Classic API (Nivel B) y se necesita desde
código ABAP Cloud (Nivel A), se usa el patrón **wrapper**:

```
ABAP Cloud (Nivel A)
    ↓ llama a
Wrapper Class/IF (Nivel B) — componente de software tipo ABAP Classic
    ↓ llama a
Classic API (BAPI, FM, etc.)
```

**Herramienta:** https://github.com/SAP-samples/tier2-rfc-proxy (wrapper generator)
**Documentación:** SAP Community blog "How to generate a wrapper for Function Modules/BAPIs in Tier 2"

**Cuándo crear wrapper:**
- El BAPI/FM existe como Classic API en el repositorio (Nivel B)
- Se necesita desde un contexto ABAP Cloud
- Se crea en un software component tipo ABAP Classic separado
- El wrapper expone una interfaz limpia que el Nivel A puede consumir

---

## 7. Software Components — organización del desarrollo

En S/4HANA Cloud Private Edition, los software components se clasifican como:

| Tipo | Lenguaje ABAP | Nivel resultante |
|------|-------------|-----------------|
| **ABAP Cloud** | ABAP for Cloud Development | A |
| **ABAP Classic** | All ABAP (clásico) | B, C o D según APIs usadas |

```
Transacción: RSMAINTAIN_SWCOMPONENTS (desde ABAP Platform 2022)
→ Crear software component
→ Asignar tipo: ABAP Cloud o ABAP Classic
→ Asignar transportabilidad
```

**Roles de desarrollador por nivel:**
```
PFCG → copiar rol SAP_BC_ABAP_DEVELOPER_5
Objeto autorización: S_ABPLNGVS
  Valor "ABAP For Cloud Development" → developer Nivel A únicamente
  Valor "All activities"             → developer Niveles B/C/D
```

---

## 8. Transformation roadmap — código ECC / legacy

Para sistemas con gran volumen de código ABAP clásico:

### Clasificar el portfolio actual
```
1. Ejecutar ATC con variante CLOUD_READINESS + S4HANA_READINESS sobre todos los Z*
2. Agrupar findings por nivel A/B/C/D
3. Priorizar por impacto en negocio + frecuencia de cambio
```

### Estrategia de remediación por nivel
| Nivel actual | Acción recomendada |
|-------------|-------------------|
| **D** | Prioridad máxima: eliminar modificaciones, reemplazar con Extension Points / Released APIs, o retirar si no se usa |
| **C** | Roadmap documentado: monitorear con SYCM, migrar a B o A cuando exista API disponible; tratar como tiempo-limitado |
| **B** | Aceptable. Buscar equivalente Released API para migración gradual a A |
| **A** | Mantener. Es el estado objetivo |

### Herramientas de soporte
- **SYCM** → Simplification Database: changelog de objetos SAP (detecta cambios antes del upgrade)
- **SLIN** → Syntax check extendido ABAP
- **SAP Joule para Developers** → IA asistida para transformación de código ABAP clásico a ABAP Cloud
- **RISE with SAP Methodology Dashboard** → métricas de adopción Clean Core en tiempo real
- **SAP Business Accelerator Hub** → catálogo de Released APIs disponibles por módulo

---

<!-- ABIX: lo que sigue (tablas resumen y gobierno) es material de consulta; ABIX no lo inyecta en cada turno. Está en este archivo: léelo con Read si hace falta. -->
<!-- abix:fin-nucleo -->

## 9. Tablas resumen rápido

### Tecnologías por nivel

| Tecnología | Nivel |
|-----------|-------|
| ABAP Cloud + Released API (on-stack) | A |
| SAP Build Apps / Process Automation (BTP) | A |
| CAP (Cloud Application Programming, BTP) | A |
| BAPI (Classic API en repositorio) | B |
| IDoc estándar SAP | B |
| Customer Exit / Enhancement Spot SAP | B |
| ALV (ABAP List Viewer) | B |
| SmartForms / SAPScript | B |
| Classic Workflow | B |
| Web Dynpro ABAP | B |
| SELECT directo sobre tablas SAP no liberadas | C |
| Function Modules SAP sin clasificar | C |
| GOS, ADK, ILM, TAANA | C |
| Modificación de objetos SAP | D |
| Implicit Enhancements | D |
| UPDATE/INSERT sobre tablas SAP | D |
| Objetos marcados noAPI | D |

### Errores comunes al clasificar

| Error | Realidad |
|-------|---------|
| "Los BAPIs son siempre Nivel A" | ❌ BAPIs son Nivel B (Classic API), no Released APIs |
| "Classic ABAP = siempre Nivel D" | ❌ Classic ABAP puede ser B o C según los objetos usados |
| "ATC sin findings = código perfecto" | ⚠️ ATC solo verifica lo que está en el repositorio; revisa también patrones de diseño |
| "Wrapper = Nivel A automáticamente" | ❌ El wrapper en sí es Nivel B; el código que LO LLAMA desde ABAP Cloud es A |
| "SELECT sobre tabla SAP = siempre Nivel D" | ❌ Depende del estado de la tabla en el repositorio; puede ser B o C |

---

## 10. Governance y métricas Clean Core

### KPIs sugeridos por SAP

| KPI | Qué medir |
|-----|----------|
| % código en Nivel A | Meta: aumentar con cada sprint |
| % código en Nivel D | Meta: 0% — prioridad absoluta de reducción |
| Volumen exemptions ATC | Si crece sin revisión → señal de governance drift |
| Objetos C sin roadmap documentado | Todos deben tener plan de remediación |
| Tiempo de upgrade post-remediación | Benchmark: antes vs después de clean core |

### Proceso de governance recomendado
```
Todo objeto nuevo → clasificar nivel en el momento del diseño
Si Nivel C o D   → aprobación arquitecto + documentación de alternativas evaluadas
                 → timeline de retiro o migración
Revisión mensual → ATC automático en CI/CD + reporte de tendencias
Antes de upgrade → SYCM check de todos los objetos C usados en código Z
```

---

*Fuentes: SAP Clean Core Extensibility Whitepaper (agosto 2025), SAP Community Blog "ABAP Extensibility Guide – Clean Core for SAP S/4HANA Cloud" (enero 2026), SAP News Center "How to Extend SAP S/4HANA Cloud the Right Way" (agosto 2025), GitHub SAP/abap-atc-cr-cv-s4hc (repositorio oficial), SAP Learning Hub "Practicing Clean Core Extensibility", SAP Note 3565942, SAP Note 3449860, SAP Community Blog "Object Release State in Cloudification Repository Viewer" (marzo 2026)*
