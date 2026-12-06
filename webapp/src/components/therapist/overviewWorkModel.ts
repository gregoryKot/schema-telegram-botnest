// Чистые вычисления правой колонки «Обзора» (работа): прошлая сессия, план, «между сессиями», пустая карточка.
import type { TherapistNote } from '../../../../shared/src/apiTypes';
import { compareNotesAsc } from '../../../../shared/src/therapy/notesPage';
import type { TherapyPath } from '../../../../shared/src/therapy/path/pathModel';
import { currentPhaseIndex } from '../../../../shared/src/therapy/path/pathPlan';
import type { PlanItem } from '../../../../shared/src/therapy/plan/planItem';
import { calendarDaysAgo } from '../../../../shared/src/utils/calendarAgo';
import { LONG_AGO_DAYS, longAgoLabel } from '../../../../shared/src/utils/longAgo';
import { pluralRu } from '../../../../shared/src/utils/pluralRu';
import { pathWeekText } from './plan/path/pathHeadText';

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
const NOTE_CLAMP_LINES = 8; // то же число — в line-clamp у .ov-note.is-clamped

/** Заметка длиннее восьми строк: строку считаем по переносам и ~70 знакам (jsdom строк не меряет). */
export function isLongNote(text: string): boolean {
  const lines = text.split('\n').reduce((sum, line) => sum + Math.max(1, Math.ceil(line.length / NOTE_LINE_CHARS)), 0);
  return lines > NOTE_CLAMP_LINES;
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

/** Строка пути в «Картине»: «Фаза 2 · 14-я неделя из 40»; ни одна фаза не идёт — только неделя.
 *  Пути нет, он грузится или ещё не стартовал — null. */
export function overviewPathText(path: TherapyPath | null | undefined, today: string): string | null {
  if (!path) return null;
  const week = pathWeekText(path.startDate, path.phases, today);
  if (!week) return null;
  const current = currentPhaseIndex(path.phases);
  return current >= 0 ? `Фаза ${current + 1} · ${week}` : week;
}

/** В «Картине» есть что показать: схемы, режимы, строка пути или строка плана (активный или «плана нет»). */
export function pictureHasRows(schemas: number, modes: number, plan: PlanBlock, path: string | null = null): boolean {
  return schemas > 0 || modes > 0 || path != null || plan.kind === 'active' || plan.kind === 'empty';
}

/** Индекс «было → стало»: самый ранний и самый поздний оценённый день начиная с `sinceDay` (null — вся история);
 *  нужны два разных дня, иначе null. */
export function indexShift(
  history: readonly { date: string; index: number | null }[],
  sinceDay: string | null,
): { from: number; to: number } | null {
  const rated = history
    .filter((h): h is { date: string; index: number } => h.index != null && (!sinceDay || h.date >= sinceDay))
    .sort((a, b) => a.date.localeCompare(b.date));
  const first = rated[0];
  const last = rated[rated.length - 1];
  return first && last && first.date !== last.date ? { from: first.index, to: last.index } : null;
}

interface EmptyInput {
  goals: boolean;
  schemas: number;
  modes: number;
  notes: number;
  diary: number;
  tasks: number;
  plan: PlanBlock;
}

/** Карточка совсем пуста: нет ничего, что вводил терапевт или клиент; план ещё грузится — пока не пуста. */
export function isOverviewEmpty(i: EmptyInput): boolean {
  const noPlan = i.plan.kind === 'empty' || i.plan.kind === 'failed';
  return !i.goals && i.schemas + i.modes + i.notes + i.diary + i.tasks === 0 && noPlan;
}
