// Предусловие eslint-храповика: node_modules во всех пакетах. Без них конфиг
// (webapp тянет eslint-plugin-react-hooks) падает стектрейсом, а typed-линт
// видит неразрешённые типы как any — гейт останавливается с подсказкой.
import { existsSync } from 'fs';
import { join } from 'path';

const PACKAGES = ['.', 'webapp', 'shared', 'game'];

/** Пакеты (с package.json), у которых нет node_modules. */
export function missingDeps(root) {
  return PACKAGES.filter(
    (p) =>
      existsSync(join(root, p, 'package.json')) &&
      !existsSync(join(root, p, 'node_modules')),
  );
}

/** Однострочная подсказка: какие `npm ci` выполнить. */
export function installHint(missing) {
  const cmds = missing.map((p) =>
    p === '.' ? 'npm ci --silent' : `npm ci --prefix ${p} --silent`,
  );
  return `❌ eslint-храповик: нет node_modules (${missing.join(', ')}) — выполни: ${cmds.join(' && ')}`;
}
