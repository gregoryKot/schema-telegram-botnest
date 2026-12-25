// Чистые вычисления «Обзора»: прошлая сессия, план, «между сессиями», пустая карточка.
import type { TherapistNote } from '../../../../shared/src/apiTypes';
import { compareNotesAsc } from '../../../../shared/src/therapy/notesPage';
import type { PlanItem } from '../../../../shared/src/therapy/plan/planItem';
import { calendarDaysAgo } from '../../../../shared/src/utils/calendarAgo';
import { LONG_AGO_DAYS, longAgoLabel } from '../../../../shared/src/utils/longAgo';
import { pluralRu } from '../../../../shared/src/utils/pluralRu';

/** Самая поздняя заметка сессии (дата, затем время создания): порядок массива не обещан. */
export function latestNote(notes: readonly TherapistNote[]): TherapistNote | null {
  return notes.reduce<TherapistNote | null>((last, n) => (!last || compareNotesAsc(last, n) < 0 ? n : last), null);
}

/** «сегодня» / «вчера» / «3 дня назад» / «2 недели назад» / «2 месяца назад» / «год назад»; будущее и мусор — ''. */
export function pastLabel(day: string, today: string): string {
  const days = calendarDaysAgo(day, today);
  if (Number.isNaN(days) || days < 0) return '';
  if (days === 0) return 'сегодня';
  if (days === 1) return 'вчера';
  if (days < 7) return `${days} ${pluralRu(days, 'день', 'дня', 'дней')} назад`;
  if (days < LONG_AGO_DAYS) {
    const weeks = Math.floor(days / 7);
    return weeks === 1 ? 'неделю назад' : `${weeks} ${pluralRu(weeks, 'неделя', 'недели', 'недель')} назад`;
  }
  return longAgoLabel(day, today);
}

const NOTE_LINE_CHARS = 70;

/** Текст длиннее `max` строк: строку считаем по переносам и ~70 знакам (jsdom строк не меряет). */
export function isLongNote(text: string, max: number): boolean {
  const lines = text.split('\n').reduce((sum, line) => sum + Math.max(1, Math.ceil(line.length / NOTE_LINE_CHARS)), 0);
  return lines > max;
}

const PLAN_ROWS = 3;

export type PlanBlock =
  | { kind: 'pending' }
  | { kind: 'failed' }
  | { kind: 'empty' }
  | { kind: 'idle' }
  | { kind: 'active'; items: PlanItem[] };

/** Что рисовать из плана: «снятые» не живые; грузится, не загрузился или нет активных — блока нет. */
export function planBlock(items: readonly PlanItem[] | null, failed: boolean): PlanBlock {
  if (failed) return { kind: 'failed' };
  if (items === null) return { kind: 'pending' };
  const live = items.filter((i) => i.status !== 'dropped');
  if (live.length === 0) return { kind: 'empty' };
  const active = live.filter((i) => i.status === 'active').slice(0, PLAN_ROWS);
  return active.length > 0 ? { kind: 'active', items: active } : { kind: 'idle' };
}

export interface IndexShift { from: number; to: number; fromDay: string; toDay: string }

/** Индекс «было → стало»: самый ранний и самый поздний оценённый день начиная с `sinceDay` (null — вся история);
 *  нужны два разных дня, иначе null. */
export function indexShift(
  history: readonly { date: string; index: number | null }[],
  sinceDay: string | null,
): IndexShift | null {
  const rated = history
    .filter((h): h is { date: string; index: number } => h.index != null && (!sinceDay || h.date >= sinceDay))
    .sort((a, b) => a.date.localeCompare(b.date));
  const first = rated[0];
  const last = rated[rated.length - 1];
  return first && last && first.date !== last.date ? { from: first.index, to: last.index, fromDay: first.date, toDay: last.date } : null;
}

interface EmptyInput {
  /** Сколько заполнено текстов: цель, запрос. */
  texts: number;
  /** Отмеченные схемы, режимы и запросы справочника. */
  terms: number;
  notes: number;
  diary: number;
  tasks: number;
  plan: PlanBlock;
}

/** Карточка совсем пуста: нет ничего, что вводил терапевт или клиент; план ещё грузится — пока не пуста. */
export function isOverviewEmpty(i: EmptyInput): boolean {
  const noPlan = i.plan.kind === 'empty' || i.plan.kind === 'failed';
  return i.texts + i.terms + i.notes + i.diary + i.tasks === 0 && noPlan;
}
