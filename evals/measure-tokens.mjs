#!/usr/bin/env node
// Tokens de skills por sesión real, comparando una versión publicada (app + skills de git) con el árbol
// de trabajo. Reproduce claudeService: 1er mensaje = cuerpos + references pegadas + índice; siguientes =
// solo cuerpos de skills nuevas; lo inyectado se relee de caché en cada turno posterior.
// Solo la parte de skills (la sesión completa también lleva conversación, archivos y resultados de SAP).
//
// Uso: node evals/measure-tokens.mjs --app <commit app> --skills <commit abix-skills> [--modulo FI] [core functional …]
// --modulo: módulo del workspace para todas las sesiones (48 de 49 workspaces reales tienen uno;
// sin el flag no se mide el paso de MODULE_SKILLS, que cargaba sap-abap-cds en todo mensaje).
import { loadSelector, loadSkills, loadSessions, metaOf, pastedReferences, skillsTree, CATEGORIES } from './lib-selection.mjs';

const arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : undefined; };
const appRef = arg('--app'), skillsRef = arg('--skills'), mod = arg('--modulo');
if (!appRef || !skillsRef) { console.error('Uso: node evals/measure-tokens.mjs --app <commit> --skills <commit> [categorías]'); process.exit(2); }
const cats = process.argv.slice(2).filter((a, i, all) => !a.startsWith('--') && !['--app', '--skills', '--modulo'].includes(all[i - 1]));
const useCats = cats.length ? cats : ['core', 'functional', 'tooling'];
const sessions = loadSessions();
const tok = c => c / 3.7; // mezcla de español, inglés y código
const states = [
  ['publicado', await loadSelector(appRef), loadSkills(skillsTree(skillsRef), useCats)],
  ['actual', await loadSelector(), loadSkills(undefined, useCats)],
];
for (const [name, SEL, skills] of states) {
  const meta = metaOf(skills);
  let first = 0, later = 0, cache = 0;
  for (const msgs of sessions) {
    const sel = SEL.selectRelevantSkills(msgs[0], mod, [...skills.keys()], meta);
    let chars = sel.reduce((a, s) => a + SEL.skillBody(skills.get(s).raw).length + 20, 0);
    const r = pastedReferences(SEL, skills, sel, msgs[0]);
    chars += r.size + SEL.formatReferencesIndex(r.indexed, 'C:/repo/.claude/skills').length;
    first += chars;
    const loaded = new Set(sel); let ctx = chars;
    for (let i = 1; i < msgs.length; i++) {
      cache += ctx;
      for (const s of SEL.selectRelevantSkills(msgs[i], mod, [...skills.keys()], meta)) {
        if (loaded.has(s)) continue;
        const n = SEL.skillBody(skills.get(s).raw).length; later += n; ctx += n; loaded.add(s);
      }
    }
  }
  const S = sessions.length;
  console.log(`${name.padEnd(10)} 1er mensaje ${Math.round(tok(first / S))} · skills nuevas después ${Math.round(tok(later / S))} · releído de caché ${Math.round(tok(cache / S))} tokens/sesión`);
}
console.log(`(${sessions.length} sesiones; categorías: ${useCats.join(', ')}; módulo: ${mod || 'ninguno'}; estimación chars/3,7)`);
