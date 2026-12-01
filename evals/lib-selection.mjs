// Utilidades compartidas por los scripts measure-* / simulate-references: compilan el selector de skills
// REAL de ABIX (src/services/skillSelection.ts) desde el árbol de trabajo o desde una versión de git,
// cargan skills de C:\abix-skills (o de una versión de git) y leen los mensajes reales del chat.
import fs from 'fs';
import os from 'os';
import path from 'path';
import { execSync } from 'child_process';
import { fileURLToPath, pathToFileURL } from 'url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const APP = process.env.ABIX_APP || 'C:/sap-cockpit';
export const SESSIONS = process.env.ABIX_SESSIONS || 'C:/dev/sap-cockpit/.claude/chat-sessions';
export const CATEGORIES = ['core', 'functional', 'tooling', 'ui', 'btp', 'data'];

/** Compila skillSelection.ts del árbol de trabajo (ref = undefined) o de un commit de la app. */
export async function loadSelector(ref) {
  const src = ref
    ? execSync(`git show ${ref}:src/services/skillSelection.ts`, { cwd: APP }).toString()
    : fs.readFileSync(`${APP}/src/services/skillSelection.ts`, 'utf8');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'abix-sel-'));
  fs.writeFileSync(`${tmp}/settingsStub.ts`, "export const useSettingsStore = { getState: () => ({ chatPhase: 'normal' }) };\n");
  fs.writeFileSync(`${tmp}/sel.ts`, src);
  const esbuild = await import(pathToFileURL(`${APP}/node_modules/esbuild/lib/main.js`).href);
  (esbuild.default || esbuild).buildSync({
    entryPoints: [`${tmp}/sel.ts`], bundle: true, format: 'esm', platform: 'node',
    alias: { '@/store/settingsStore': `${tmp}/settingsStub.ts` }, outfile: `${tmp}/sel.mjs`, logLevel: 'warning',
  });
  return import(pathToFileURL(`${tmp}/sel.mjs`).href);
}

/** Carpeta con las skills de un commit de abix-skills (git archive), o ROOT si ref es undefined. */
export function skillsTree(ref) {
  if (!ref) return ROOT;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'abix-skills-'));
  const cats = CATEGORIES.filter(c => { try { execSync(`git cat-file -e ${ref}:${c}`, { cwd: ROOT, stdio: 'ignore' }); return true; } catch { return false; } });
  execSync(`git archive ${ref} ${cats.join(' ')} | tar -x -C "${dir.replace(/\\/g, '/')}"`, { cwd: ROOT, shell: 'bash' });
  return dir;
}

/** Map nombre → { dir, cat, raw, refs, kw } de las categorías pedidas. */
export function loadSkills(tree = ROOT, cats = CATEGORIES) {
  const m = new Map();
  for (const cat of cats) {
    const r = path.join(tree, cat);
    if (!fs.existsSync(r)) continue;
    for (const s of fs.readdirSync(r)) {
      const dir = path.join(r, s);
      if (!fs.existsSync(path.join(dir, 'SKILL.md'))) continue;
      const refs = fs.existsSync(path.join(dir, 'references')) ? fs.readdirSync(path.join(dir, 'references')).filter(f => f.endsWith('.md')).sort() : [];
      let kw = []; try { kw = JSON.parse(fs.readFileSync(path.join(dir, 'plugin.json'), 'utf8')).keywords || []; } catch {}
      m.set(s, { dir, cat, raw: fs.readFileSync(path.join(dir, 'SKILL.md'), 'utf8'), refs, kw });
    }
  }
  return m;
}

export const metaOf = skills => ({ keywords: new Map([...skills].map(([k, v]) => [k, v.kw])), modules: new Map() });

/** Sesiones reales: array de arrays de mensajes del usuario (texto, recortado a 2000 caracteres). */
export function loadSessions() {
  const out = [];
  for (const f of fs.readdirSync(SESSIONS)) {
    try {
      const msgs = Object.values(JSON.parse(fs.readFileSync(path.join(SESSIONS, f), 'utf8')))
        .filter(m => m && m.role === 'user' && typeof m.content === 'string' && m.content.length > 15)
        .map(m => m.content.slice(0, 2000));
      if (msgs.length) out.push(msgs);
    } catch {}
  }
  return out;
}

/** References que se pegarían (con su tamaño) y las que irían al índice, como en claudeService. */
export function pastedReferences(SEL, skills, selected, prompt) {
  let size = 0; const pasted = []; const indexed = [];
  for (const s of selected) {
    const sk = skills.get(s); if (!sk) continue;
    for (const f of sk.refs) {
      const p = path.join(sk.dir, 'references', f);
      const c = fs.readFileSync(p, 'utf8');
      if (size < 12000 && SEL.isReferenceRelevant(f, prompt)) {
        const t = SEL.formatPastedReference ? SEL.formatPastedReference(s, f, c, p)
          : `### Reference: ${s}/${f}\n${c.replace(/^---[\s\S]*?---\s*/, '').substring(0, 4000)}`;
        size += t.length; pasted.push({ ref: `${s}/${f}`, chars: t.length, cut: c.length > 4000 });
      } else indexed.push({ skill: s, file: f, title: SEL.referenceTitle(c, f), sizeKb: Math.max(1, Math.round(c.length / 1024)) });
    }
  }
  return { pasted, indexed, size };
}
