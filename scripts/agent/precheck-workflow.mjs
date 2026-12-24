// Разбор ci.yml и его локальных composite actions в список гейтов для precheck.
// Проверяется спеком src/test-support/agent-precheck.spec.ts.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// Шаг ci.yml вида `- run: node scripts/<имя>.mjs [аргументы]` (или `run:` без
// дефиса в шаге с `name:`). Хвостовой YAML-комментарий (` # …`) отрезается.
// Аргументы — только простые токены: `&&`, пайп, подстановка оболочки шагом не
// считаются, иначе precheck запустил бы не то, что запускает CI (спек сверяет,
// что каждая команда `node scripts/…` из ci.yml разобрана).
const STEP_RE =
  /^\s*(?:-\s+)?run:\s+node\s+scripts\/([A-Za-z0-9._-]+\.mjs)((?:\s+[A-Za-z0-9_./=:@,-]+)*)\s*(?:\s#.*)?$/;
const JOB_RE = /^ {2}([A-Za-z0-9_-]+):\s*(?:#.*)?$/;
const TOP_KEY_RE = /^[A-Za-z0-9_-]+:/;
// Свёрнутый `run: >-` (e2e-шаг джобы backend): соседние строки — одна команда через пробел,
// пустая строка — перевод строки, дальше другая команда. Литеральный `run: |` не склеиваем.
const FOLDED_RUN_RE = /^(\s*(?:-\s+)?)run:\s*>[-+]?\s*(?:#.*)?$/;

// Шаг `uses: ./.github/actions/<имя>`: run-шаги composite action считаются шагами той же джобы.
const LOCAL_ANY_RE = /^\s*(?:-\s+)?uses:\s+\.\//;
const LOCAL_USES_RE = /^\s*(?:-\s+)?uses:\s+\.\/(\.github\/actions\/[A-Za-z0-9_-]+)\s*(?:#.*)?$/;

const indentOf = (line) => line.length - line.trimStart().length;

/** Строки ci.yml, где каждая команда свёрнутого `run: >-` стала строкой `run: <команда>`. */
function unfoldRuns(lines) {
  const out = [];
  for (let i = 0; i < lines.length; i++) {
    const head = FOLDED_RUN_RE.exec(lines[i]);
    if (!head) {
      out.push(lines[i]);
      continue;
    }
    // Блок кончается на первой непустой строке не правее ключа `run`.
    const parts = [];
    while (
      i + 1 < lines.length &&
      (lines[i + 1].trim() === '' || indentOf(lines[i + 1]) > head[1].length)
    ) {
      parts.push(lines[++i].trim());
    }
    for (const cmd of parts.join('\n').split(/\n{2,}/)) {
      const one = cmd.trim().replace(/\n/g, ' ');
      if (one) out.push(`${head[1]}run: ${one}`);
    }
  }
  return out;
}

/**
 * Гейты из текста ci.yml в порядке файла, без повторов (повтор — та же команда
 * целиком, с аргументами). Для каждого — джоба, где он встретился первым.
 * `readAction(каталог)` отдаёт текст action.yml локального composite action.
 * @returns {{job: string, script: string, args: string[], command: string}[]}
 */
export function gatesFromWorkflow(yamlText, readAction) {
  const gates = [];
  const seen = new Set();
  let inJobs = false;
  let job = null;
  const addStep = (line) => {
    const step = STEP_RE.exec(line);
    if (!step) return;
    const args = step[2].trim() ? step[2].trim().split(/\s+/) : [];
    const command = ['node', `scripts/${step[1]}`, ...args].join(' ');
    if (seen.has(command)) return;
    seen.add(command);
    gates.push({ job, script: step[1], args, command });
  };
  const lines = yamlText.split('\n').map((raw) => raw.replace(/\r$/, ''));
  for (const line of unfoldRuns(lines)) {
    if (TOP_KEY_RE.test(line)) {
      inJobs = /^jobs:\s*(?:#.*)?$/.test(line);
      job = null;
      continue;
    }
    if (!inJobs) continue;
    const jobMatch = JOB_RE.exec(line);
    if (jobMatch) {
      job = jobMatch[1];
      continue;
    }
    if (job === null) continue;
    const local = LOCAL_USES_RE.exec(line);
    if (!local) {
      if (LOCAL_ANY_RE.test(line)) throw new Error(`не разбираю локальный action: ${line.trim()}`);
      addStep(line);
      continue;
    }
    // Без чтения action его гейты пропали бы молча.
    if (!readAction) throw new Error(`нечем прочитать ${local[1]}/action.yml`);
    const inner = readAction(local[1]).split('\n').map((raw) => raw.replace(/\r$/, ''));
    const nested = inner.find((raw) => LOCAL_ANY_RE.test(raw));
    if (nested) throw new Error(`вложенный локальный action не разбирается: ${nested.trim()}`);
    unfoldRuns(inner).forEach(addStep);
  }
  return gates;
}

/** Гейты настоящего репозитория: ci.yml плюс action.yml из `.github/actions`. */
export function gatesFromRepo(root) {
  const read = (path) => readFileSync(join(root, path), 'utf8');
  return gatesFromWorkflow(read('.github/workflows/ci.yml'), (dir) => read(`${dir}/action.yml`));
}
