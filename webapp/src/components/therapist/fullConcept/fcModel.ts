// Отвеченность и порядок вопросов: прогресс глав и место, где остановились.
import { hasValue } from './fcLists';
import type { Doc, FcBlock, AnyQuestion, FcTextField } from './fcTypes';

export function blockFilled(block: FcBlock, d: Doc): boolean {
  switch (block.kind) {
    case 'texts':
      return block.fields.some((f) => f.value(d).trim() !== '');
    case 'scale':
      return block.value(d) !== undefined;
    case 'levels':
      return block.rows.some((r) => r.level.value(d) !== undefined || r.note.value(d).trim() !== '');
    case 'problems':
      return (d.life?.problems ?? []).some((p) => p.text?.trim());
    case 'steps':
      return block.steps.some((s) => s.parts.some((p) => blockFilled(p, d)));
    case 'goals':
      return block.items.some((g) => Object.entries(g).some(([name, v]) => name !== 'id' && hasValue(v)));
    case 'columns':
      return block.columns.some((c) => c.value(d).length > 0);
    default:
      return block.value(d).length > 0;
  }
}

export const questionFilled = (q: AnyQuestion, d: Doc): boolean => q.blocks.some((b) => blockFilled(b, d));

export function chapterProgress(questions: AnyQuestion[], chapter: string, d: Doc) {
  const own = questions.filter((q) => q.chapter === chapter);
  return { done: own.filter((q) => questionFilled(q, d)).length, total: own.length };
}

/** Где продолжить: первый неотвеченный; всё отвечено — первый вопрос. */
export const resumeId = (questions: AnyQuestion[], d: Doc): string =>
  (questions.find((q) => !questionFilled(q, d)) ?? questions[0])?.id ?? '';

/** Куда ведёт тап по главе: в первый неотвеченный её вопрос. */
export const chapterStart = (questions: AnyQuestion[], chapter: string, d: Doc): string =>
  resumeId(questions.filter((q) => q.chapter === chapter), d);

/** Вопросы того же подраздела — сегменты прогресса над заголовком. */
export const siblings = (questions: AnyQuestion[], q: AnyQuestion): AnyQuestion[] =>
  questions.filter((x) => x.chapter === q.chapter && x.group === q.group);

/** Какое поле открыто сразу: первое пустое; спрятанное за кнопкой и пустое — никакое. */
export function initialOpen(fields: FcTextField[], folded: string | undefined, d: Doc): string | null {
  if (folded && !fields.some((f) => f.value(d))) return null;
  return (fields.find((f) => !f.value(d)) ?? fields[0])?.id ?? null;
}
