import { posix } from 'path';

// Переиспользуемое поле, освобождённое от детекции (правило №7: своё имя тега,
// а не `<textarea`), прячет потребителей от скана: каждый, кто его импортирует,
// обязан сам детектить или быть освобождён поимённо.

// Отдаёт наружу строку: onChange/onText/… с параметром `string`.
const TEXT_CALLBACK_RE =
  /\bon[A-Z]\w*\??:\s*(?:\(\s*\w+\??:\s*string\b|Dispatch<SetStateAction<string)/;
const EXPORT_RE = /export\s+(?:default\s+)?(?:function|const)\s+([A-Z]\w*)/g;

// Статический и ленивый импорт файла поля: путь решает, а не имя — default и
// `lazy(() => import(…))` видны так же; `import type` не в счёт.
const IMPORT_RE =
  /^import\s+(?!type\b)([^;'"]*?)\s*from\s*'(\.[^']*)'|\bimport\(\s*'(\.[^']*)'\s*\)/gm;

function imports(path: string, src: string, field: string, name: string) {
  for (const [, clause, from, lazy] of src.matchAll(IMPORT_RE)) {
    const target = posix.join(posix.dirname(path), from ?? lazy);
    if (`${target}.tsx` !== field) continue;
    const named = clause?.match(/\{([^}]*)\}/)?.[1];
    const whole = lazy || !/^\{/.test(clause);
    if (whole || new RegExp(`(?<!type )\\b${name}\\b`).test(named ?? ''))
      return true;
  }
  return false;
}

/**
 * `files` — путь → исходник всех .tsx фронтенда, `fields` — файлы с полем
 * свободного текста, `covered` — у файла есть детекция или названная причина.
 * Результат — `потребитель → Компонент` без того и другого.
 */
export function uncoveredWrapperConsumers(
  files: Record<string, string>,
  fields: string[],
  covered: (path: string) => boolean,
  detects: (src: string) => boolean,
): string[] {
  const out: string[] = [];
  for (const field of fields) {
    const src = files[field];
    if (detects(src) || !TEXT_CALLBACK_RE.test(src)) continue;
    for (const [, name] of src.matchAll(EXPORT_RE)) {
      for (const [path, consumer] of Object.entries(files)) {
        if (imports(path, consumer, field, name) && !covered(path))
          out.push(`${path} → ${name}`);
      }
    }
  }
  return [...new Set(out)].sort();
}
