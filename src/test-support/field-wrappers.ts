// Переиспользуемое поле, освобождённое от детекции (правило №7: своё имя тега,
// а не `<textarea`), прячет потребителей от скана: каждый, кто его импортирует,
// обязан сам детектить или быть освобождён поимённо.

// Отдаёт наружу строку: onChange/onText/… с параметром `string`.
const TEXT_CALLBACK_RE =
  /\bon[A-Z]\w*\??:\s*(?:\(\s*\w+\??:\s*string\b|Dispatch<SetStateAction<string)/;
const EXPORT_RE = /export\s+(?:default\s+)?(?:function|const)\s+([A-Z]\w*)/g;

const imports = (src: string, name: string) =>
  new RegExp(
    `^import\\s+(?!type\\b)(?:${name}\\b|[^;'"]*\\{[^}]*(?<!type )\\b${name}\\b)`,
    'm',
  ).test(src);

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
        if (path !== field && imports(consumer, name) && !covered(path))
          out.push(`${path} → ${name}`);
      }
    }
  }
  return [...new Set(out)].sort();
}
