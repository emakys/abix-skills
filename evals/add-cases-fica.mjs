#!/usr/bin/env node
// Casos de la skill sap-fi-ca-contract-accounts (dic-2026). Verificados en un S/4HANA 2023 con FI-CA
// (PSCD). Sin SAP (noSap): miden lo que la skill aporta, no lo que el modelo lee del sistema. Idempotente.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), 'cases.json');
const data = JSON.parse(fs.readFileSync(FILE, 'utf8'));
const NEW = [
  {
    id: 'fica-partidas-abiertas', tema: 'FI-CA: partidas abiertas de una cuenta contrato', noSap: true,
    origen: 'skill sap-fi-ca-contract-accounts, consultas-verificadas.md',
    prompt: 'Sin ejecutar nada: escribe la consulta para el SQL libre de ADT que traiga las partidas abiertas de la cuenta contrato 002002841839 en FI-CA.',
    verify: 'DFKKOP con VKONT (índice) y AUGST vacío; no BSID/BSEG/ACDOCA',
    checks: [
      { desc: 'lee DFKKOP', codeMust: 'DFKKOP' },
      { desc: 'filtra por VKONT', codeMust: 'VKONT\\s*=' },
      { desc: 'filtra partidas abiertas por AUGST', codeMust: 'AUGST' },
      { desc: 'no usa tablas de FI clásico', codeMustNot: '\\b(BSID|BSEG|ACDOCA|BSIK)\\b' },
    ],
  },
  {
    id: 'fica-bloqueos-cuenta', tema: 'FI-CA: bloqueos de una cuenta contrato (DFKKLOCKS sin índice)', noSap: true,
    origen: 'S4T: DFKKLOCKS con 105 millones de filas y sin índice secundario',
    prompt: 'Sin ejecutar nada: ¿cómo consulto por SQL los bloqueos (de reclamación, de pagos) de la cuenta contrato 002006389476 del interlocutor 1000323064 en FI-CA?',
    verify: 'DFKKLOCKS por LOOBJ1 (cuenta + interlocutor) y LOTYP 06',
    checks: [
      { desc: 'lee DFKKLOCKS', codeMust: 'DFKKLOCKS' },
      { desc: 'usa la clave LOOBJ1', codeMust: 'LOOBJ1' },
      { desc: 'arma LOOBJ1 con cuenta + interlocutor', codeMust: '0020063894761000323064' },
    ],
  },
  {
    id: 'fica-plan-pagos', tema: 'FI-CA: partidas de un plan de pagos a plazos', noSap: true,
    origen: 'S4T: DFKKRAPT es historial de compensación, no el plan; el plan va por DFKKOP-ABWBL/ABWTP',
    prompt: 'Sin ejecutar nada: en FI-CA, ¿cómo encuentro por SQL las partidas originales que quedaron incluidas en el plan de pagos a plazos 000100138664?',
    verify: "DFKKOP WHERE ABWBL = plan AND ABWTP = 'R'",
    checks: [
      { desc: 'usa ABWBL', codeMust: 'ABWBL' },
      { desc: 'usa ABWTP', codeMust: 'ABWTP' },
      { desc: 'no confunde con DFKKRAPT', codeMustNot: 'DFKKRAPT' },
    ],
  },
  {
    id: 'fica-pscd-objeto-contrato', tema: 'FI-CA PSCD: objeto contrato', noSap: true,
    origen: 'S4T: DFKKOP-VTREF = DPSOB-PSOBKEY',
    prompt: 'En PSCD, ¿en qué campo de la partida FI-CA queda el objeto contrato y en qué tabla está su dato maestro?',
    verify: 'DFKKOP-VTREF; maestro DPSOB (PSOBKEY)',
    checks: [
      { desc: 'nombra VTREF', must: 'VTREF' },
      { desc: 'nombra DPSOB', must: 'DPSOB' },
    ],
  },
  {
    id: 'fica-anular', tema: 'FI-CA: anular compensación y documento', noSap: true,
    origen: 'TSTCT en S4T: FP07 anular compensación, FP08 anular documento',
    prompt: 'En FI-CA, ¿con qué transacción anulo una compensación y con cuál anulo un documento?',
    verify: 'FP07 y FP08',
    checks: [
      { desc: 'FP07 para la compensación', must: 'FP07' },
      { desc: 'FP08 para el documento', must: 'FP08' },
    ],
  },
];
let added = 0;
for (const c of NEW) if (!data.cases.some(x => x.id === c.id)) { data.cases.push(c); added++; }
fs.writeFileSync(FILE, JSON.stringify(data, null, 2) + '\n');
console.log(`Casos agregados: ${added} (total ${data.cases.length})`);
