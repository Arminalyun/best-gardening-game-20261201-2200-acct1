// Moonpetal Gardens — a make.fun best-game entry (Node 22, standard library
// only). The game is this directory's game/ folder: plain static files a
// desktop browser loads offline (game/index.html and its ES modules, no
// library and no network request). This program hands it in: it copies game/
// and screenshots/ from beside this file to /output and writes
// /output/dossier.json, the summary the judge reads, with the vendored
// make.fun library. Before the dossier it runs a static sanity check of its
// own — the page must exist, every file the page can reach must be local and
// free of external references, and the screenshots must be in cap.
//
// Serve it locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import { DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES, DossierError, GAME_PATH_MAX_BYTES, INDEX_HTML_MAX_BYTES, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

/** Copy a directory tree while skipping every dotfile and dot-directory.
 *  The grader rejects any output path whose part starts with a dot
 *  (screenshots/.gitkeep, .DS_Store, ...), so a plain recursive copy of
 *  game/ or screenshots/ fails run_completes the moment such a file sits
 *  in the repo (e.g. a .gitkeep left by the GitHub web upload). */
function copyWithoutDotfiles(srcDir: string, dstDir: string): void {
  cpSync(srcDir, dstDir, {
    recursive: true,
    filter: (src) => {
      const rel = src.slice(srcDir.length).split('/').filter((p) => p !== '');
      return !rel.some((part) => part.startsWith('.'));
    },
  });
}

/** Every file game/index.html can reach: the page itself, its script/link
 *  targets, and the static (and literal dynamic) imports of those modules. */
function reachableFiles(gameDir: string): string[] {
  const seen = new Set<string>();
  const queue: string[] = ['index.html'];
  const importRe = /(?:import\s+[^'"]*?from\s*|export\s+[^'"]*?from\s*|import\s*\(\s*)['"]([^'"]+)['"]/g;
  const refRe = /(?:src|href)\s*=\s*["']([^"']+)["']/g;
  while (queue.length > 0) {
    const rel = queue.pop()!;
    if (seen.has(rel)) continue;
    seen.add(rel);
    const path = join(gameDir, rel);
    let text: string;
    try {
      text = readFileSync(path, 'utf8');
    } catch {
      continue;
    }
    const refs = new Set<string>();
    if (rel.endsWith('.html')) {
      for (const m of text.matchAll(refRe)) refs.add(m[1]);
    }
    if (rel.endsWith('.js') || rel.endsWith('.mjs') || rel.endsWith('.html')) {
      for (const m of text.matchAll(importRe)) refs.add(m[1]);
    }
    for (const ref of refs) {
      if (ref.startsWith('data:') || ref.startsWith('#')) continue;
      const clean = ref.split('?')[0].split('#')[0];
      const target = clean.startsWith('/') ? clean.slice(1) : join(rel.split('/').slice(0, -1).join('/'), clean);
      const norm = target.split('/').filter((p) => p !== '.' && p !== '').join('/');
      if (norm && !norm.startsWith('..') && !seen.has(norm)) queue.push(norm);
    }
  }
  return [...seen];
}

/** Static sanity check: local-only game, no external references, valid shots.
 *  Returns a list of problems (empty when the entry is clean). */
function sanityProblems(rootDir: string): string[] {
  const problems: string[] = [];
  const gameDir = join(rootDir, 'game');
  const indexPath = join(gameDir, 'index.html');
  if (!existsSync(indexPath)) {
    problems.push('game/index.html is missing');
    return problems;
  }
  if (statSync(indexPath).size > INDEX_HTML_MAX_BYTES) {
    problems.push(`game/index.html is over ${INDEX_HTML_MAX_BYTES} bytes`);
  }
  const banned: [RegExp, string][] = [
    [/https?:\/\//, 'an external URL'],
    [/fetch\s*\(/, 'a fetch() call'],
    [/XMLHttpRequest/, 'XMLHttpRequest'],
    [/\bnew\s+Worker\s*\(/, 'a Web Worker'],
    [/\beval\s*\(/, 'eval()'],
    [/new\s+Function\s*\(/, 'new Function()'],
    [/document\.cookie/, 'document.cookie'],
  ];
  for (const rel of reachableFiles(gameDir)) {
    const path = join(gameDir, rel);
    let text: string;
    try {
      text = readFileSync(path, 'utf8');
    } catch {
      problems.push(`game/${rel} cannot be read`);
      continue;
    }
    for (const [re, what] of banned) {
      if (re.test(text)) problems.push(`game/${rel} contains ${what}`);
    }
  }
  const shotsDir = join(rootDir, 'screenshots');
  if (!existsSync(shotsDir)) {
    problems.push('screenshots/ is missing');
    return problems;
  }
  const shots = readdirSync(shotsDir).filter((n) => !n.startsWith('.')).sort();
  if (shots.length < 3 || shots.length > 4) {
    problems.push(`screenshots/ holds ${shots.length} images (need 3 or 4)`);
  }
  const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  for (const name of shots) {
    const path = join(shotsDir, name);
    const bytes = statSync(path).size;
    if (bytes > 262144) problems.push(`screenshots/${name} is ${bytes} bytes (max 262144)`);
    const head = readFileSync(path).subarray(0, 8);
    if (!head.equals(png) && !(head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff)) {
      problems.push(`screenshots/${name} is neither a PNG nor a JPEG`);
    }
  }
  return problems;
}

/** Every refusal buildDossier would make of `dir`, one line each — the same
 *  walk buildDossier does, so a local run reports all of them at once. */
function dossierRefusals(dir: string): string[] {
  const found: string[] = [];
  const n = (v: number): string => v.toLocaleString('en-US');
  const gameDir = join(dir, 'game');
  if (!existsSync(gameDir)) {
    found.push('dossier: game/ is missing or not a directory');
    return found;
  }
  let entries = 0;
  let total = 0;
  const stack: string[] = [''];
  while (stack.length > 0) {
    const rel = stack.pop()!;
    const abs = rel === '' ? gameDir : join(gameDir, rel);
    let listing;
    try {
      listing = readdirSync(abs, { withFileTypes: true });
    } catch {
      found.push(`dossier: game/${rel === '' ? '' : rel + '/'} cannot be read`);
      continue;
    }
    for (const e of listing) {
      const path = rel === '' ? e.name : `${rel}/${e.name}`;
      if (Buffer.byteLength(path) > GAME_PATH_MAX_BYTES) {
        found.push(`dossier cap: game/${path} is a path of ${n(Buffer.byteLength(path))} bytes (max ${n(GAME_PATH_MAX_BYTES)})`);
      }
      entries += 1;
      const st = statSync(join(gameDir, path));
      if (st.isDirectory()) stack.push(path);
      else if (st.isFile()) total += st.size;
      else found.push(`dossier: game/${path} is a symbolic link or special file`);
    }
  }
  if (entries > caps.game_max_files) found.push(`dossier cap: game/ has ${n(entries)} entries (max ${n(caps.game_max_files)})`);
  if (total > caps.game_max_bytes) found.push(`dossier cap: game/ files come to ${n(total)} bytes (max ${n(caps.game_max_bytes)})`);
  if (!existsSync(join(gameDir, 'index.html'))) found.push('dossier: game/index.html is missing');
  const shotsDir = join(dir, 'screenshots');
  if (!existsSync(shotsDir)) {
    found.push('dossier: screenshots/ is missing');
  } else {
    const shots = readdirSync(shotsDir).filter((e) => !e.startsWith('.')).sort();
    if (shots.length === 0) found.push('dossier: screenshots/ holds no image');
    if (shots.length > DOSSIER_MAX_IMAGES) found.push(`dossier cap: screenshots/ has ${n(shots.length)} files (max ${DOSSIER_MAX_IMAGES})`);
    for (const name of shots) {
      const bytes = statSync(join(shotsDir, name)).size;
      if (bytes > DOSSIER_MAX_BYTES) found.push(`dossier cap: screenshots/${name} is ${n(bytes)} bytes (max ${n(DOSSIER_MAX_BYTES)})`);
    }
  }
  return found;
}

const sanity = sanityProblems(here);
if (sanity.length > 0) {
  console.error(`main.ts: sanity check failed (${sanity.length} problem${sanity.length === 1 ? '' : 's'}):`);
  for (const line of sanity) console.error(`  ${line}`);
  process.exitCode = 1;
} else {
  mkdirSync(out, { recursive: true });
  copyWithoutDotfiles(join(here, 'game'), join(out, 'game'));
  mkdirSync(join(out, 'screenshots'), { recursive: true });
  if (existsSync(join(here, 'screenshots'))) copyWithoutDotfiles(join(here, 'screenshots'), join(out, 'screenshots'));
  try {
    writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
    console.log('main.ts: wrote dossier.json');
  } catch (err) {
    if (!(err instanceof DossierError)) throw err;
    const found = dossierRefusals(out);
    console.error(`main.ts: no dossier.json written: buildDossier refuses this entry (${found.length} reason${found.length === 1 ? '' : 's'}):`);
    for (const line of found) console.error(`  ${line}`);
    console.error(`(buildDossier stopped at the first it met: ${err.message})`);
    process.exitCode = 1;
  }
}
