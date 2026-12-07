// «Цикл режимов» бланка: строка поля modeTransitions — переход «Режим A → Режим B»; шаг, узнавший схему или режим
// клиента по названию или словам клиента, пишется названием записи (с заглавных), прочее — как написано.
import type { RecordGroup, RecordItem } from './conceptTabModel';
import { textLines } from './conceptBlankModel';

const norm = (s: string) => s.toLowerCase().replace(/ё/g, 'е').replace(/[«»"]/g, '').replace(/\s+/g, ' ').trim();

/** Слова, по которым шаг узнаёт запись: название, его части через «/» и слова клиента; короче 4 букв — не ключ. */
const keys = (r: RecordItem) => [r.term, ...r.term.split('/'), r.alias].map(norm).filter((k) => k.length >= 4);

/** Запись, чьё самое длинное слово стоит в шаге; ни одной — null. */
export function matchRecord(step: string, records: RecordItem[]): RecordItem | null {
  const s = norm(step);
  let best: { r: RecordItem; len: number } | null = null;
  for (const r of records) {
    for (const k of keys(r)) if (s.includes(k) && (!best || k.length > best.len)) best = { r, len: k.length };
  }
  return best?.r ?? null;
}

/** Шаги перехода: строка режется по стрелкам «→» и «->»; без стрелок — один шаг. */
export function cycleSteps(line: string): string[] {
  return line.split(/\s*(?:→|->)\s*/).map((s) => s.trim()).filter(Boolean);
}

/** Строки раздела: по строке поля, шаги через « → »; узнанный шаг — названием записи. */
export function cycleLines(text: string | null | undefined, groups: RecordGroup[]): string[] {
  const all = groups.flatMap((g) => g.items);
  return textLines(text).map((line) => cycleSteps(line).map((s) => matchRecord(s, all)?.term ?? s).join(' → '));
}
