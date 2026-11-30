#!/usr/bin/env node
// Гейт «что можно добавить, то можно убрать» (.claude/rules/undo-parity.md).
//
// Класс багов: запись добавляется в одном месте, а убрать её там нельзя или
// удаление не доходит до мест показа (запрос из справочника, 2026-11).
// 1) Каждая пишущая ручка (POST/PUT/PATCH в *.controller.ts) либо имеет
//    парный DELETE по тому же пути (`/x` или `/x/:param`), либо записана в
//    scripts/undo-parity-baseline.json: `undo` — ручка отмены (любой метод), или
//    status overwrite | action | hole с причиной. `hole` — известная дыра:
//    ключ обязан стоять строкой в docs/BACKLOG.md.
// 2) Событие фронта `announce<X>Appended|Added|Created` (шина «запись
//    добавлена» между экранами) имеет пару `announce<X>Removed|Deleted` —
//    иначе другие экраны узнают о добавлении, но не об удалении.
// Красное: ручка/событие без решения, протухшая запись, undo на несуществующую
// ручку, причина-отписка. Флага --update нет: решение человека.
import { execFileSync } from 'child_process';
import { readFileSync, existsSync } from 'fs';
import { join, resolve } from 'path';
import { fileURLToPath } from 'url';
import { parseControllerFile } from './persistent-throttle-parse.mjs';

const ROOT = resolve(import.meta.dirname, '..');
const BASELINE_PATH = join(ROOT, 'scripts', 'undo-parity-baseline.json');
const BACKLOG_PATH = join(ROOT, 'docs', 'BACKLOG.md');
const STATUSES = new Set(['overwrite', 'action', 'hole']);
const RED_FLAGS = ['todo', 'потом', 'позже', 'legacy'];
const ADD_EVENT =
  /export\s+(?:function|const)\s+announce(\w+?)(Appended|Added|Created)\b/g;

function files(dir, re) {
  const out = execFileSync(
    'git',
    ['ls-files', '--cached', '--others', '--exclude-standard', '--', dir],
    {
      cwd: ROOT,
      encoding: 'utf8',
      maxBuffer: 64 * 1024 * 1024,
    },
  );
  return out.split('\n').filter((f) => re.test(f) && existsSync(join(ROOT, f)));
}

function collectRoutes() {
  const writes = new Map();
  const deletes = new Set();
  const all = new Set();
  for (const file of files('src', /^src\/.*\.controller\.ts$/)) {
    for (const h of parseControllerFile(readFileSync(join(ROOT, file), 'utf8'))
      .handlers) {
      all.add(h.key);
      if (h.key.startsWith('DELETE ')) deletes.add(h.key);
      else if (/^(POST|PUT|PATCH) /.test(h.key))
        writes.set(h.key, `${file}:${h.line}`);
    }
  }
  return { writes, deletes, all };
}

function collectEvents() {
  const adds = new Map();
  let text = '';
  const front = /^(webapp|shared)\/src\/.*\.(ts|tsx)$/;
  for (const file of [
    ...files('webapp/src', front),
    ...files('shared/src', front),
  ]) {
    if (/\.(test|spec)\.tsx?$/.test(file)) continue;
    const src = readFileSync(join(ROOT, file), 'utf8');
    text += src;
    for (const m of src.matchAll(ADD_EVENT))
      adds.set(`event:announce${m[1]}${m[2]}`, { file, base: m[1] });
  }
  const paired = (base) =>
    new RegExp(`\\bannounce${base}(Removed|Deleted)\\b`).test(text);
  return { adds, paired };
}

const autoPair = (key, deletes) => {
  const path = key.replace(/^\w+ /, '');
  return deletes.has(`DELETE ${path}`) || deletes.has(`DELETE ${path}/:param`);
};

function entryProblem(key, entry, routes, backlog) {
  if (entry?.undo) {
    return routes.has(entry.undo) && entry.undo !== key
      ? null
      : `${key}: undo «${entry.undo}» — такой ручки нет`;
  }
  if (!STATUSES.has(entry?.status))
    return `${key}: нужен undo или status overwrite|action|hole`;
  const reason = String(entry.reason ?? '').trim();
  if (reason.length < 20)
    return `${key}: ${entry.status} без внятной причины (короче 20 символов)`;
  const flag = RED_FLAGS.find((w) => reason.toLowerCase().includes(w));
  if (flag) return `${key}: причина похожа на отписку (слово «${flag}»)`;
  if (entry.status === 'hole' && !backlog.includes(`\`${key}\``)) {
    return `${key}: дыра (hole) не записана в docs/BACKLOG.md — строка с ключом \`${key}\` (в обратных кавычках) обязательна`;
  }
  return null;
}

function main() {
  let baseline;
  try {
    baseline = JSON.parse(readFileSync(BASELINE_PATH, 'utf8'));
  } catch {
    console.error(
      'Нет бейслайна scripts/undo-parity-baseline.json (флага --update нет).',
    );
    process.exit(1);
  }
  const backlog = existsSync(BACKLOG_PATH)
    ? readFileSync(BACKLOG_PATH, 'utf8')
    : '';
  const { writes, deletes, all } = collectRoutes();
  const { adds, paired } = collectEvents();
  const needs = new Map();
  for (const [k, where] of writes)
    if (!autoPair(k, deletes)) needs.set(k, where);
  for (const [k, { file, base }] of adds) if (!paired(base)) needs.set(k, file);

  const problems = [];
  const fresh = [...needs.keys()].filter((k) => !(k in baseline));
  if (fresh.length) {
    problems.push(
      'добавление без пары удаления и без решения в бейслайне:',
      ...fresh.map((k) => `   ${k}  (${needs.get(k)})`),
    );
  }
  const stale = Object.keys(baseline).filter((k) => !needs.has(k));
  if (stale.length) {
    problems.push(
      'протухшие записи (ручки/события нет или пара удаления уже есть — убери запись):',
      ...stale.map((k) => `   ${k}`),
    );
  }
  for (const [k, entry] of Object.entries(baseline)) {
    const p = needs.has(k) ? entryProblem(k, entry, all, backlog) : null;
    if (p) problems.push(p);
  }

  if (problems.length) {
    console.error(
      '❌ Гейт «добавил — можно убрать» (.claude/rules/undo-parity.md):\n',
    );
    for (const p of problems) console.error(p);
    console.error(
      '\nЗапись, которую можно добавить, убирается там же, и удаление видно везде, где она показана.\n' +
        'Парный DELETE по тому же пути (`/x` или `/x/:param`) находится сам. Иначе — запись в\n' +
        'scripts/undo-parity-baseline.json:\n' +
        '  "POST /api/x": { "undo": "DELETE /api/y/:param" }               — отмена по другому пути\n' +
        '  "POST /api/x": { "status": "overwrite", "reason": "…" }          — следующая запись затирает (настройка)\n' +
        '  "POST /api/x": { "status": "action", "reason": "…" }             — записи для человека не остаётся\n' +
        '  "POST /api/x": { "status": "hole", "reason": "…" }               — известная дыра, ключ строкой в BACKLOG\n' +
        'Событие announce<X>Appended — рядом announce<X>Removed, и экраны слушают оба.',
    );
    process.exit(1);
  }
  const holes = Object.values(baseline).filter(
    (e) => e.status === 'hole',
  ).length;
  console.log(
    `✓ гейт «добавил — можно убрать»: ${writes.size} пишущих ручек, ${adds.size} событий — все с решением; дыр в долге: ${holes}.`,
  );
}

if (resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)) main();
