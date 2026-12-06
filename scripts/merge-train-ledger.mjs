// Блок «Бейслайны» в теле PR-поезда: что изменил пересчёт на сведённом дереве
// (правило №15 — рост бейслайна виден в описании PR). Чистые функции.
const HEAD = '### Бейслайны';
const KEYS_MAX = 10;

const parse = (text) => {
  try {
    const data = JSON.parse(text || '{}');
    return data && typeof data === 'object' && !Array.isArray(data) ? data : {};
  } catch {
    return {};
  }
};
const signed = (n) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0');
const sum = (o) => Object.values(o).reduce((s, v) => s + (Number(v) || 0), 0);

/**
 * Строка блока по одному бейслайну или null (не изменился). `owners` — ключ →
 * номера пассажиров, чьё слияние тронуло этот путь (атрибуция «кто вызвал»).
 */
export function baselineLine(file, beforeText, afterText, owners = {}) {
  const before = parse(beforeText);
  const after = parse(afterText);
  const keys = [
    ...new Set([...Object.keys(before), ...Object.keys(after)]),
  ].sort();
  const moved = keys
    .map((k) => ({ k, d: (Number(after[k]) || 0) - (Number(before[k]) || 0) }))
    .filter((x) => x.d !== 0 || x.k in before !== x.k in after);
  if (!moved.length) return null;
  const total = sum(after) - sum(before);
  const added = keys.filter((k) => !(k in before)).length;
  const removed = keys.filter((k) => !(k in after)).length;
  const dir =
    total > 0
      ? `вырос на ${total}`
      : total < 0
        ? `уменьшился на ${-total}`
        : 'сумма та же';
  const item = ({ k, d }) => {
    const who = (owners[k] ?? []).map((n) => `#${n}`).join(', ');
    return `\`${k}\` ${signed(d)}${who ? ` (${who})` : ''}`;
  };
  const grew = moved.filter((x) => x.d > 0).sort((a, b) => b.d - a.d);
  const shrank = moved.filter((x) => x.d < 0).sort((a, b) => a.d - b.d);
  const part = (name, xs) =>
    xs.length
      ? `; ${name}: ${xs.slice(0, KEYS_MAX).map(item).join(', ')}${xs.length > KEYS_MAX ? ` и ещё ${xs.length - KEYS_MAX}` : ''}`
      : '';
  return `- \`${file}\`: ${dir} (записей: +${added}, −${removed})${part('выросло', grew)}${part('уменьшилось', shrank)}`;
}

/** Тело поезда с блоком (прежний блок заменяется); нет строк — блока нет. Метка состава остаётся последней. */
export function withLedger(body, lines) {
  const at = body.indexOf('<!-- merge-train:');
  const [text, mark] =
    at < 0 ? [body, ''] : [body.slice(0, at), body.slice(at)];
  const clean = text.split(`\n\n${HEAD}\n`)[0].trimEnd();
  const block = lines.length
    ? `\n\n${HEAD}\nПересчитаны на дереве поезда:\n${lines.join('\n')}`
    : '';
  return `${clean}${block}${mark ? `\n\n${mark}` : ''}`;
}
