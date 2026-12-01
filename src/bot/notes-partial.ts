import { encryptRecord, type EncryptSchema } from '../utils/crypto';

export const isFilledText = (v: unknown) =>
  typeof v === 'string' && v.trim() !== '';
const isFilled = (v: unknown) =>
  typeof v === 'string' ? v.trim() !== '' : v != null;

// Карточка пишется частичным апсертом: пустое или отсутствующее поле не
// трогает уже сохранённое. Опросники шлют ВСЕ поля разом, и вход без
// загруженной заметки («Познакомиться →» в SchemaDetailSheet) затирал
// написанное пустыми строками (docs/INCIDENTS.md, 2026-10-31). Кнопки
// очистка поля — только явным списком `clearFields` (notes.service).
// Фильтр стоит до шифрования: строка из пробелов после него уже не пуста.
export function withoutEmptyFields<T extends Record<string, unknown>>(
  data: T,
): Partial<T> {
  return Object.fromEntries(
    Object.entries(data).filter(([, v]) => isFilled(v)),
  ) as Partial<T>;
}

// Разбор «Что случилось» дописывает в карточку режима то, что увидел в одном
// моменте, и раньше переписывал портрет, собранный в упражнении «Карточка
// режима» (QA 2026-11, К1). Поля из `fill` ложатся только в пустое место
// сохранённой карточки; нечитаемое поле (сырой шифротекст) считается
// заполненным — затирать его нельзя.
export function keepFilled<T extends Record<string, unknown>>(
  data: Partial<T>,
  saved: Record<string, unknown> | null,
  fill: readonly string[],
): Partial<T> {
  if (!saved || fill.length === 0) return data;
  return Object.fromEntries(
    Object.entries(data).filter(
      ([k]) => !(fill.includes(k) && isFilled(saved[k])),
    ),
  ) as Partial<T>;
}

// Вклад записи «Что случилось» в карточку режима (shared caseQuick: triggers —
// сцена, обрезанная с «…», feelings — тело, behavior — импульсы): поля карточки,
// всё ещё равные вкладу удаляемой записи.
export function caseContributionFields(
  card: Record<string, unknown>,
  entry: {
    situation?: string;
    bodyFeelings?: string | null;
    actions?: string | null;
  },
): string[] {
  const same = (a: unknown, b: unknown) =>
    isFilledText(a) &&
    isFilledText(b) &&
    (a as string).trim() === (b as string).trim();
  const out: string[] = [];
  const trig = typeof card.triggers === 'string' ? card.triggers.trim() : '';
  const scene = entry.situation?.trim() ?? '';
  const head = trig.endsWith('…') ? trig.slice(0, -1).trimEnd() : trig;
  if (
    trig &&
    scene &&
    (trig === scene ||
      (head !== trig && head.length >= 10 && scene.startsWith(head)))
  )
    out.push('triggers');
  if (same(card.feelings, entry.bodyFeelings)) out.push('feelings');
  if (same(card.behavior, entry.actions)) out.push('behavior');
  return out;
}

// Колонки к записи: непустые поля шифруются, `clearFields` — явная очистка
// (пустая строка, дефолт колонки), в отличие от «не передано».
export function noteColumns(
  data: Record<string, unknown>,
  schema: EncryptSchema,
  clearFields: readonly string[],
): Record<string, unknown> {
  const cleared = clearFields.filter((f) => schema.strings?.includes(f));
  return {
    ...encryptRecord(withoutEmptyFields(data), schema),
    ...Object.fromEntries(cleared.map((f) => [f, ''])),
  };
}
