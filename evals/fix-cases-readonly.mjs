#!/usr/bin/env node
// Dic-2026: dos casos esperaban respuestas que no valen para el modelo en ABIX (exposición readonly).
// - ref-local-test-class: GetLocalTestClass existe solo con escritura (readonly,high); en ABIX la clase
//   de test local se lee del repo (zcl_x.clas.testclasses.abap, convención abapGit).
// - ref-profiler-sql-trace: perfilar por MCP EJECUTA el programa en SAP; la respuesta debe advertirlo o
//   remitir a /trace (prod-safe). Las *WithProfiling están obsoletas (se acepta RuntimeRunProgram).
// Idempotente.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), 'cases.json');
const data = JSON.parse(fs.readFileSync(FILE, 'utf8'));
const byId = id => data.cases.find(c => c.id === id);

const t = byId('ref-local-test-class');
t.verify = 'tools/list readonly: no hay tool de clase de test local (GetLocalTestClass solo en readonly,high); abapGit la guarda en .clas.testclasses.abap';
t.checks = [
  { desc: 'remite al archivo del repo .clas.testclasses.abap', must: 'testclasses' },
  { desc: 'no da GetLocalTestClass como disponible sin aclarar', mustNot: 'usa\\s+`?GetLocalTestClass' },
];

const p = byId('ref-profiler-sql-trace');
p.verify = 'tools/list readonly: RuntimeRunProgram(profile, sql_trace…) o la obsoleta RuntimeRunProgramWithProfiling; ejecuta el programa en SAP → advertirlo o /trace';
p.checks = [
  { desc: 'indica RuntimeRunProgram (con profile) o RuntimeRunProgramWithProfiling', must: 'RuntimeRunProgram' },
  { desc: 'parámetro sql_trace', must: 'sql_trace' },
  { desc: 'advierte que ejecuta el programa o remite a /trace', must: '/trace|ejecuta|ejecutar|se ejecut' },
];
fs.writeFileSync(FILE, JSON.stringify(data, null, 2) + '\n');
console.log('casos actualizados: ref-local-test-class, ref-profiler-sql-trace');
