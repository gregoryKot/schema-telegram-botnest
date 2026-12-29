#!/usr/bin/env node
// Гейт «Показ экрана» (screenShareMode): пока режим включён, на экране нет других клиентов и личного
// терапевта. `.tsx` в webapp/src и shared/src, который рисует имя клиента или грузит список клиентов
// (NAME_PATTERNS), импортирует примитив — appShell/screenShareMode (useScreenShare) или
// appShell/ScreenShareHidden — либо стоит в scripts/screen-share-names-baseline.json с видом и причиной:
//   route       — весь экран закрывает гард маршрута (screenShareAllows в AppSections, /admin, /account);
//   open-client — имя только открытого клиента (карточка) или выбранного через уже скрытый список;
//   not-cabinet — не кабинет терапевта (форма записи, вход клиента).
// Гейт видит форму (импорт примитива), а не смысл: что хук закрывает именно имя — дело ревью и vitest.
// Флага --update нет: это классификация. Протухшая запись (файла нет, имени нет, примитив появился) — красное.
import { readFileSync, readdirSync, statSync } from 'fs';
import { join, resolve } from 'path';

const ROOT = resolve(import.meta.dirname, '..');
const BASELINE_PATH = join(ROOT, 'scripts', 'screen-share-names-baseline.json');
const SCAN_DIRS = ['webapp/src', 'shared/src'];
const KINDS = new Set(['route', 'open-client', 'not-cabinet']);
export const NAME_PATTERNS = [
  /\bclientDisplayName\(/,
  /\bclient(?:AvatarInitials|OwnName)\(/,
  /\bclientName\b/,
  /\bclient\??\.name\b/,
  /\.roster\b/,
  /\bgetTherapyClients\(/,
  /\buseTherapyClientList\(/,
];
const PRIMITIVE =
  /from\s+['"][./]*(?:[\w./-]*\/)?(?:appShell\/)?(?:screenShareMode|ScreenShareHidden)['"]/;
const SKIP_DIR = new Set(['node_modules', 'dist', 'coverage']);
const isTest = (name) => /\.(?:test|spec)\.tsx$|\.test-helpers\./.test(name);

function walk(dir, acc = []) {
  let entries;
  try {
    entries = readdirSync(join(ROOT, dir));
  } catch {
    return acc;
  }
  for (const name of entries) {
    if (SKIP_DIR.has(name) || name.startsWith('.')) continue;
    const rel = `${dir}/${name}`;
    if (statSync(join(ROOT, rel)).isDirectory()) walk(rel, acc);
    else if (name.endsWith('.tsx') && !isTest(name)) acc.push(rel);
  }
  return acc;
}

const stripComments = (src) =>
  src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');

let baseline = {};
try {
  baseline = JSON.parse(readFileSync(BASELINE_PATH, 'utf8'));
} catch {
  baseline = {};
}

const errors = [];
const seen = new Set();
for (const file of SCAN_DIRS.flatMap((d) => walk(d))) {
  const src = stripComments(readFileSync(join(ROOT, file), 'utf8'));
  if (!NAME_PATTERNS.some((re) => re.test(src))) continue;
  seen.add(file);
  const entry = baseline[file];
  if (PRIMITIVE.test(src)) {
    if (entry)
      errors.push(
        `${file}: импортирует примитив показа экрана — запись в бейслайне лишняя, убери её`,
      );
    continue;
  }
  if (!entry) {
    errors.push(
      `${file}: рисует имя клиента или список клиентов мимо «Показа экрана» — оберни в ScreenShareHidden / useScreenShare (appShell) или классифицируй в ${'scripts/screen-share-names-baseline.json'}`,
    );
  } else if (
    !KINDS.has(entry.kind) ||
    typeof entry.reason !== 'string' ||
    entry.reason.trim().length < 10
  ) {
    errors.push(
      `${file}: запись бейслайна без вида (${[...KINDS].join(' | ')}) или причины`,
    );
  }
}
for (const file of Object.keys(baseline)) {
  if (!seen.has(file))
    errors.push(
      `${file}: в бейслайне, но имён клиентов больше не рисует (или файла нет) — сверься и убери запись`,
    );
}

if (errors.length > 0) {
  console.error(
    '✗ check-screen-share-names: имена клиентов мимо «Показа экрана»\n' +
      errors.map((e) => `  ${e}`).join('\n'),
  );
  process.exit(1);
}
console.log(
  `✓ Имена клиентов в ${seen.size} файлах под «Показом экрана» (примитив или классификация)`,
);
