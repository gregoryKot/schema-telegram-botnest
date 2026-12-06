// Сверка контрактов бэкенд ↔ shared (правило №4): бэкенд shared не импортирует,
// поэтому сравниваются тексты интерфейсов без комментариев и пробелов.
export function interfaceBodies(src: string): Map<string, string> {
  const out = new Map<string, string>();
  const re = /export interface (\w+)(?: extends \w+)? \{/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(src))) {
    let depth = 1;
    let i = re.lastIndex;
    while (depth > 0 && i < src.length) {
      if (src[i] === '{') depth++;
      if (src[i] === '}') depth--;
      i++;
    }
    const body = src
      .slice(m.index, i)
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/\/\/[^\n]*/g, '')
      .replace(/\s+/g, '');
    out.set(m[1], body);
  }
  return out;
}
