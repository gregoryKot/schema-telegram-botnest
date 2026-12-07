// Обход webapp/src и shared/src и поиск полноэкранных оверлеев — общий для гейтов
// check-history-sheet.mjs и check-screen-registry.mjs: оба обязаны видеть одни и те же листы.
import { readFileSync, readdirSync, statSync } from 'fs';
import { join } from 'path';
import { callsHistorySheet, frameOverlays, inlineOverlays, overlaysByComponent } from './history-sheet-detect.mjs';
import { classDeclarations, classOverlays } from './history-sheet-css.mjs';
import { elementOverlays } from './history-sheet-jsx.mjs';

export const SCAN_DIRS = ['webapp/src', 'shared/src'];
const SKIP_DIR = new Set(['node_modules', 'dist', 'coverage']);
const isTest = (name) => /\.(?:test|spec)\.tsx?$|\.test-helpers\./.test(name);

function walk(root, dir, acc = []) {
  let entries;
  try {
    entries = readdirSync(join(root, dir));
  } catch {
    return acc;
  }
  for (const name of entries) {
    if (SKIP_DIR.has(name) || name.startsWith('.')) continue;
    const rel = join(dir, name);
    if (statSync(join(root, rel)).isDirectory()) walk(root, rel, acc);
    else acc.push(rel.split('\\').join('/'));
  }
  return acc;
}

/** { decls, overlays: Map<файл, компоненты-оверлеи>, hooked: Set<файл с вызовом useHistorySheet> } */
export function scanOverlays(root) {
  const files = SCAN_DIRS.flatMap((d) => walk(root, d));
  const decls = classDeclarations(files.filter((f) => f.endsWith('.css')).map((f) => readFileSync(join(root, f), 'utf8')));
  const overlays = new Map();
  const hooked = new Set();
  for (const rel of files.filter((f) => f.endsWith('.tsx') && !isTest(f))) {
    const src = readFileSync(join(root, rel), 'utf8');
    if (callsHistorySheet(src)) hooked.add(rel);
    const hits = [...inlineOverlays(src), ...classOverlays(src, decls), ...elementOverlays(src, decls), ...frameOverlays(src)];
    if (hits.length) overlays.set(rel, overlaysByComponent(src, hits));
  }
  return { decls, overlays, hooked };
}
