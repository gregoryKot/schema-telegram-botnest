// Чистые функции для scripts/agent/precheck.mjs: разбор ci.yml (и его локальных actions), список
// пропускаемых гейтов, форматирование вывода. Ничего не запускает и не
// трогает диск — поэтому проверяется спеком src/test-support/agent-precheck.spec.ts
// без git и без подпроцессов.

// Гейты, которые precheck НЕ запускает: им нужна сборка, прогон покрытия, БД
// или полная установка eslint — быстрой проверкой по файлам они не бывают,
// их проверит CI. Имя — файл гейта (аргументы не важны: `--package webapp` и
// `--package shared` пропускаются вместе). Причина — одна строка. Список не
// «исключения из проверки», а честная граница инструмента: спек
// agent-precheck.spec.ts требует, чтобы каждый ключ стоял в ci.yml, а любой
// гейт вне списка запускался.
export const NEEDS_BUILD = {
  'check-coverage-ratchet.mjs':
    'сам гоняет весь jest с покрытием — минуты и сборка',
  'check-zero-coverage.mjs': 'судит coverage-summary.json прогона check-coverage-ratchet',
  'check-frontend-coverage-ratchet.mjs':
    'сам гоняет vitest с покрытием, нужен npm ci во фронтендах',
  'check-bundle-size-ratchet.mjs':
    'меряет готовые webapp/dist — нужна сборка фронтенда',
  'check-css-link-order.mjs':
    'читает собранный webapp/dist/index.html — нужна сборка фронтенда',
  'check-eslint-ratchet.mjs':
    'запускает eslint по всему репозиторию — нужны node_modules всех пакетов и prisma generate; локально: node scripts/check-eslint-ratchet.mjs --changed',
  'check-query-plans.mjs':
    'судит .perf/plans.json, который пишет замер EXPLAIN на живом Postgres (джоба perf)',
  'check-mutation-ratchet.mjs':
    'судит отчёт Stryker reports/mutation/*.json — его пишет прогон Stryker (джоба mutation-changed)',
  'mutation-changed-files.mjs':
    'сравнивает ветку с origin/main и пишет в $GITHUB_OUTPUT — только в CI',
  'jest-exit-guard.mjs':
    'не гейт, а сторож прогонов jest джобы backend (юнит под TZ и e2e) — минуты',
  'check-pr-size.mjs': 'судит закоммиченный дифф ветки с origin/main и метку PR из события — только в CI; локально: node scripts/check-pr-size.mjs',
};

export { gatesFromWorkflow } from './precheck-workflow.mjs';

/** Делит гейты на «запускаем» и «пропускаем» (с причиной из NEEDS_BUILD). */
export function splitGates(gates, needsBuild = NEEDS_BUILD) {
  const run = [];
  const skipped = [];
  for (const gate of gates) {
    const reason = needsBuild[gate.script];
    if (reason) skipped.push({ ...gate, reason });
    else run.push(gate);
  }
  return { run, skipped };
}

const ANSI_RE = /\x1b\[[0-9;]*[A-Za-z]/g;
const MAX_LINE = 240;

/** Последние `count` непустых строк вывода, без цветов, длинные — обрезаны. */
export function tailLines(output, count = 15) {
  const lines = output
    .replace(ANSI_RE, '')
    .split('\n')
    .map((l) => l.replace(/\s+$/, ''))
    .filter((l) => l.length > 0)
    .map((l) => (l.length > MAX_LINE ? `${l.slice(0, MAX_LINE)}…` : l));
  return lines.slice(-count);
}

/** Блок о красном гейте: заголовок и хвост вывода с отступом. */
export function formatFailure(gate, output, note = '') {
  const head = `✗ ${gate.job}: ${gate.command}${note ? ` (${note})` : ''}`;
  const body = tailLines(output).map((l) => `    ${l}`);
  return [head, ...body].join('\n');
}

/** Итоговые строки: одна зелёная или блоки красных и последняя сводка. */
export function formatSummary({ total, skipped, failures }) {
  if (failures.length === 0) {
    return (
      `✓ precheck: ${total} гейтов зелёные ` +
      `(пропущено ${skipped}: нужны сборка/БД — их проверит CI)`
    );
  }
  return [
    ...failures,
    `✗ precheck: ${failures.length} из ${total} красные`,
  ].join('\n');
}

/** Вывод `--list`: что запустится и что пропущено (с причиной). */
export function formatList(run, skipped) {
  return [
    `запускаются (${run.length}):`,
    ...run.map((g) => `  ${g.job.padEnd(8)} ${g.command}`),
    `пропускаются (${skipped.length}):`,
    ...skipped.map((g) => `  ${g.job.padEnd(8)} ${g.command} — ${g.reason}`),
  ].join('\n');
}
