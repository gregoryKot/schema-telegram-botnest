// Цикл «Коротко» плашками: шаг из поля «Как режимы сменяют друг друга» узнаёт схему или режим клиента по названию
// или словам клиента; узнанный шаг — на бумаге своей группы со знаком, остальные — тихие (триггер, реакция).
import type { SheetLook } from '../../../../../shared/src/theme/entityLook';
import { modeGuideLook, schemaGuideLook } from '../guide/guideLook';
import type { RecordGroup, RecordItem, RecordRef } from './conceptTabModel';

export interface CycleCard { label: string; title: string; sub: string; look: SheetLook | null; ref: RecordRef | null }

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

/** Слова клиента под названием: у режима — «псевдоним» и проявление, у схемы — убеждение. */
export function recordWords(r: RecordItem): string {
  return [r.alias && `«${r.alias}»`, r.note].filter(Boolean).join(': ');
}

/** Плашки цикла: «Схема»/«Режим» — у узнанных шагов; неузнанный первый — «Триггер», последний — «Реакция»;
 *  режим последним шагом после другого режима — тоже «Реакция». */
export function cycleCards(steps: string[], schemas: RecordGroup[], modes: RecordGroup[]): CycleCard[] {
  const all = [...schemas, ...modes].flatMap((g) => g.items);
  const last = steps.length - 1;
  let modesSeen = 0;
  return steps.map((step, i) => {
    const r = matchRecord(step, all);
    if (!r) return { label: i === 0 ? 'Триггер' : i === last && i > 0 ? 'Реакция' : 'Шаг', title: step, sub: '', look: null, ref: null };
    const words = recordWords(r) || (norm(step) === norm(r.term) ? '' : step);
    const ref = { kind: r.kind, id: r.id };
    if (r.kind === 'schema') return { label: 'Схема', title: r.term, sub: words, look: schemaGuideLook(r.id), ref };
    modesSeen += 1;
    return { label: modesSeen > 1 && i === last ? 'Реакция' : 'Режим', title: r.term, sub: words, look: modeGuideLook(r.id), ref };
  });
}
