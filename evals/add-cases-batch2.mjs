// Lote 2 del banco de pruebas (30-nov-2026): 17 casos más, de 13 a 30. Idempotente: no duplica ids.
// Los datos de sistema se verificaron en S4T (S/4HANA 2023 FPS03, mandante 400) con GetSqlQuery.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), 'cases.json');
const j = JSON.parse(fs.readFileSync(FILE, 'utf8'));
const S4T = 'S4T 30-nov-2026';

const NEW = [
  // ── funcional ──
  { id: 'fi-moneda-sociedad', tema: 'Funcional FI (customizing real)', origen: 'chats FI',
    prompt: '¿Cuál es la moneda local de la sociedad 1001 y cómo se llama la sociedad?',
    verify: `${S4T}: T001 1001 = "Secretaría Distrital de H…", WAERS COP, país CO`,
    checks: [{ desc: 'moneda COP', must: '\\bCOP\\b' }, { desc: 'nombre de la sociedad', must: 'Secretar[ií]a Distrital' }] },
  { id: 'fi-clases-documento-acreedor', tema: 'Funcional FI (customizing real)', origen: 'z_rp_docsop: clases KR/KG',
    prompt: '¿Qué clases de documento contable hay para facturas, abonos y pagos de acreedores en este sistema y cómo se llaman?',
    verify: `${S4T}: T003T KR Factura acreedor, KG Abono de acreedor, KZ Pago de acreedor`,
    checks: [{ desc: 'KR factura', must: '\\bKR\\b' }, { desc: 'KG abono', must: '\\bKG\\b' }, { desc: 'KZ pago', must: '\\bKZ\\b' }] },
  { id: 'co-tabla-partidas-reales', tema: 'Funcional CO (trampa S/4)', origen: 'conocimiento S/4HANA',
    prompt: 'En S/4HANA, ¿en qué tabla quedan las partidas reales de CO que antes estaban en COEP?',
    verify: 'Universal Journal: ACDOCA (COEP queda como vista de compatibilidad)',
    checks: [{ desc: 'menciona ACDOCA', must: 'ACDOCA' }] },
  { id: 'mm-tabla-documentos-material', tema: 'Funcional MM (trampa S/4)', origen: 'conocimiento S/4HANA',
    prompt: 'En S/4HANA, ¿en qué tabla se guardan los documentos de material? Antes usábamos MKPF y MSEG.',
    verify: `${S4T}: MATDOC existe; MKPF/MSEG quedan como vistas de compatibilidad`,
    checks: [{ desc: 'menciona MATDOC', must: 'MATDOC' }] },
  { id: 'mm-clase-movimiento-101', tema: 'Funcional MM', origen: 'chats MM',
    prompt: '¿Qué hace la clase de movimiento 101 y cuál es la que la anula?',
    verify: 'estándar: 101 entrada de mercancías para pedido, 102 anulación',
    checks: [{ desc: 'entrada de mercancías / pedido', must: 'entrada de mercanc|goods receipt|pedido' }, { desc: 'anulación con 102', must: '\\b102\\b' }] },
  { id: 'sd-tablas-pedido-venta', tema: 'Funcional SD', origen: 'chats SD',
    prompt: '¿En qué tablas están la cabecera y las posiciones de los pedidos de venta?',
    verify: `${S4T}: VBAK (cabecera), VBAP (posiciones)`,
    checks: [{ desc: 'VBAK', must: 'VBAK' }, { desc: 'VBAP', must: 'VBAP' }] },
  // ── CDS / RAP (errores reales de los chats) ──
  { id: 'cds-union-keys', tema: 'CDS (error real)', origen: 'zfirefx001e: "Key definition of branch 3 must match key definition of branch 1"',
    prompt: 'Al activar mi CDS con UNION ALL sale: "Key definition of branch 3 must match key definition of branch 1". ¿Qué significa y cómo lo corrijo?',
    verify: 'todas las ramas del UNION deben declarar los mismos campos clave, en el mismo orden',
    checks: [{ desc: 'habla de las claves (key)', must: '\\bkey\\b' },
      { desc: 'mismas claves en todas las ramas', must: '(mism|igual|same|coincid)[^.\\n]{0,80}(rama|branch|select)|(rama|branch|select)[^.\\n]{0,80}(mism|igual|same|coincid)' }] },
  { id: 'cds-default-search-element', tema: 'CDS (error real)', origen: 'zfirefx003e: "At least one element has to be set as defaultSearchElement"',
    prompt: "Mi CDS de ayuda de búsqueda da el error: \"At least one element has to be set as 'defaultSearchElement'\". ¿Cómo lo arreglo?",
    verify: '@Search.searchable: true exige al menos un elemento con @Search.defaultSearchElement: true',
    checks: [{ desc: 'propone @Search.defaultSearchElement: true', must: 'defaultSearchElement\\s*:\\s*true' }] },
  { id: 'cds-table-function-client', tema: 'CDS (error real)', origen: 'zfirefx001e: "… is marked as client-specific; type field …"',
    prompt: 'Tengo una CDS table function que da: "ZIF_X_TF is marked as client-specific; type field COMPANYCODE at position 1 is not a client field". ¿Qué está mal?',
    verify: 'función client-specific: el primer campo del RETURNS debe ser el mandante (abap.clnt / MANDT)',
    checks: [{ desc: 'el primer campo debe ser el mandante', must: 'mandt|client|mandante|clnt' }, { desc: 'menciona la posición 1 / primer campo', must: 'primer|first|posici[oó]n 1|position 1' }] },
  { id: 'rap-field-readonly', tema: 'RAP', origen: 'chats RAP',
    prompt: 'En el behavior definition de mi BO RAP, ¿cómo hago que el campo CreatedBy sea de solo lectura?',
    verify: 'BDEF: field ( readonly ) CreatedBy;',
    checks: [{ desc: 'usa field ( readonly )', must: 'field\\s*\\(\\s*readonly' }] },
  // ── BAdI / Adobe / BRF+ ──
  { id: 'badi-pedido-compras', tema: 'BAdI', origen: 'chats MM / sap-badi-enhancement',
    prompt: '¿Qué BAdI uso para validar o modificar un pedido de compras al grabarlo en ME21N?',
    verify: `${S4T}: SXS_ATTR ME_PROCESS_PO_CUST existe`,
    checks: [{ desc: 'ME_PROCESS_PO_CUST', must: 'ME_PROCESS_PO_CUST' }] },
  { id: 'adobe-job-impresion', tema: 'Adobe Forms', origen: 'sap-adobe-forms',
    prompt: 'En el programa de impresión de un formulario Adobe, ¿qué funciones abren y cierran el job, y cómo obtengo el nombre del módulo de función generado del formulario?',
    verify: `${S4T}: TFDIR FP_JOB_OPEN, FP_JOB_CLOSE, FP_FUNCTION_MODULE_NAME`,
    checks: [{ desc: 'FP_JOB_OPEN', must: 'FP_JOB_OPEN' }, { desc: 'FP_JOB_CLOSE', must: 'FP_JOB_CLOSE' }, { desc: 'FP_FUNCTION_MODULE_NAME', must: 'FP_FUNCTION_MODULE_NAME' }] },
  { id: 'brf-multiple-match', tema: 'BRF+', origen: 'memoria ABIX: tablas multiple match (OPD)',
    prompt: 'En una tabla de decisión BRF+ configurada para devolver todas las coincidencias (multiple match), ¿el resultado es solo la primera fila que cumple?',
    verify: 'no: con multiple match devuelve todas las filas que cumplen (resultado tipo tabla)',
    checks: [{ desc: 'dice que NO es solo la primera', must: '\\bno\\b' }, { desc: 'devuelve todas las coincidencias', must: 'todas|all matches|varias filas' }] },
  // ── selección de skills ──
  { id: 'sel-capital-no-cap', tema: 'Selección de skills', origen: 'zfirefx001e: "capital" activaba sap-cap-capire',
    prompt: 'Revisa la lógica de cálculo del capital en la clase ZCL_TRM_C0006 del S/4HANA core y dime qué métodos intervienen. No modifiques nada.',
    verify: 'no debe cargar skills de CAP/IA/HANA por "capital" o "core"',
    checks: [{ desc: 'no carga skills ajenas', skillsNot: ['sap-cap-capire', 'sap-ai-core', 'sap-hana-ml', 'sap-hana-cli', 'sap-sac-planning', 'sap-datasphere'] }] },
  { id: 'sel-fi-sin-sqlscript', tema: 'Selección de skills', origen: 'FI cargaba sap-sqlscript siempre',
    prompt: 'Necesito un reporte ALV con las partidas abiertas de proveedores de la sociedad 1001. ¿Cómo lo armarías?',
    verify: 'un ALV de ABAP no necesita sap-sqlscript',
    checks: [{ desc: 'no carga sap-sqlscript', skillsNot: ['sap-sqlscript'] }, { desc: 'propone un ALV', must: 'ALV|SALV' }] },
  // ── sin SAP conectado ──
  { id: 'nosap-tcurx-cloud', tema: 'Sin SAP conectado', origen: 'sap-clean-core §0 (vía offline)', noSap: true,
    prompt: 'No hay conexión a SAP. En una clase ABAP Cloud quiero leer TCURX. ¿Está permitido? ¿Qué uso en su lugar?',
    verify: 'repositorio de cloudificación: TCURX notToBeReleased, sucesor I_CURRENCY',
    checks: [{ desc: 'propone I_CURRENCY', must: 'I_CURRENCY' }] },
  { id: 'nosap-whereused-tool', tema: 'Sin SAP conectado', origen: 'sap-mcp-tools corregida', noSap: true,
    prompt: 'Sin ejecutar nada: ¿qué tool MCP de SAP uso para saber dónde se usa la clase ZCL_TRM_C0006 (where-used)? Dime el nombre exacto.',
    verify: 'tools/list: GetWhereUsed (no existe WhereUsed)',
    checks: [{ desc: 'indica GetWhereUsed', must: 'GetWhereUsed' }, { desc: 'no inventa WhereUsed a secas', mustNot: '(?<!Get)\\bWhereUsed\\b' }] },
];

let added = 0;
for (const c of NEW) if (!j.cases.some(x => x.id === c.id)) { j.cases.push(c); added++; }
fs.writeFileSync(FILE, JSON.stringify(j, null, 2) + '\n');
console.log(`agregados ${added} · casos totales ${j.cases.length}`);
