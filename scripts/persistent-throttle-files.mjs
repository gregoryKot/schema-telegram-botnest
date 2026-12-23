// Какие файлы смотрит check-persistent-throttle.mjs.
import { execFileSync } from 'child_process';
import { existsSync, readFileSync } from 'fs';
import { join } from 'path';

export const DECORATORS = ['Controller', 'Get', 'Post', 'Patch', 'Put', 'Delete', 'Throttle'];
// Контроллер узнаётся и по импорту `Controller`: переименование файла не выводит из-под гейта.
const NEST_CONTROLLER = /import\s*\{[^}]*\bController\b[^}]*\}\s*from\s*['"]@nestjs\/common['"]/;

export function controllerFiles(root) {
  const out = execFileSync(
    'git',
    ['ls-files', '--cached', '--others', '--exclude-standard', '--', 'src'],
    { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 },
  );
  return out
    .split('\n')
    .filter((f) => /^src\/.*\.ts$/.test(f) && !/\.(spec|test)\.ts$/.test(f) && existsSync(join(root, f)))
    .filter((f) => f.endsWith('.controller.ts') || NEST_CONTROLLER.test(readFileSync(join(root, f), 'utf8')));
}
