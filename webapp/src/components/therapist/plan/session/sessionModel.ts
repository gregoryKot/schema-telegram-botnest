// Чистая модель вкладки «План работы»: что лежит на листе ближайшей сессии и когда отмеченное с него уходит.
import { dateStringMs, shiftCalendarDay } from '../../../../../../shared/src/utils/calendarDate';
import { momentDayKey } from '../../../../../../shared/src/utils/momentDate';
import type { PathTemplatePhase } from '../../../../../../shared/src/therapy/path/templates';
import type { PathPhase, TherapyPath } from '../../../../../../shared/src/therapy/path/pathModel';
import type { PlanItem } from '../../../../../../shared/src/therapy/plan/planItem';

/** Без заметки и дней встреч отмеченное уходит с листа через неделю. */
export const DONE_KEEP_DAYS = 7;

export interface SheetClock {
  today: string;
  nextSession: string | null;
  meetingDays: readonly number[];
  notes: readonly { createdAt: string }[];
}

/** Встреча прошла после дня `since`: названная дата или день недельного ритма раньше сегодняшнего. */
function meetingPassed(since: string, { today, nextSession, meetingDays }: SheetClock): boolean {
  const next = nextSession?.slice(0, 10);
  if (next && next >= since && next < today) return true;
  for (let day = since; day < today && day < shiftCalendarDay(since, 7); day = shiftCalendarDay(day, 1))
    if (meetingDays.includes(new Date(dateStringMs(day)).getUTCDay())) return true;
  return false;
}

/** Отмеченное дело уже не на листе: после отметки сохранена заметка сессии или прошла встреча. */
export function leftSheet(item: PlanItem, clock: SheetClock): boolean {
  if (clock.notes.some((n) => n.createdAt >= item.updatedAt)) return true;
  const since = momentDayKey(item.updatedAt);
  return !since || since < shiftCalendarDay(clock.today, -DONE_KEEP_DAYS) || meetingPassed(since, clock);
}

/** Лист сессии: всё «на сессии» (active), под ним только что отмеченное; отмеченное прошлых фаз не показывается. */
export function sheetItems(items: readonly PlanItem[], clock: SheetClock, phaseId: number | null = null): PlanItem[] {
  const ours = (i: PlanItem) => phaseId === null || i.phaseId === null || i.phaseId === phaseId;
  return items
    .filter((i) => i.status === 'active' || (i.status === 'done' && ours(i) && !leftSheet(i, clock)))
    .sort((a, b) => Number(a.status === 'done') - Number(b.status === 'done') || safetyFirst(a, b) || a.position - b.position || a.id - b.id);
}

/** Сколько неотмеченных дел лист набирает сам; руками можно больше. */
export const SHEET_OPEN_MAX = 3;

/** Сколько дел ещё можно подставить самим (не больше `want`). */
export const autoRoom = (items: readonly PlanItem[], want = 2) =>
  Math.max(0, Math.min(want, SHEET_OPEN_MAX - items.filter((i) => i.status === 'active').length));

/** «Безопасность» всегда выше остального. */
const safetyFirst = (a: PlanItem, b: PlanItem) => Number(b.rubric === 'safety') - Number(a.rubric === 'safety');

/** Короткое имя фазы для ленты: из шаблона, пока фазу не переименовали; иначе часть до двоеточия. */
export function shortPhaseName(phase: Pick<PathPhase, 'name'>, tpl: PathTemplatePhase | null): string {
  if (tpl?.short && tpl.name === phase.name) return tpl.short;
  return phase.name.split(':')[0].trim() || phase.name;
}

/** Путь собран сегодня и в нём ещё ничего не отмечено и не записано: его можно заменить. */
export function freshPath(path: TherapyPath, items: readonly PlanItem[], clock: SheetClock): boolean {
  if (!path.replaceable || momentDayKey(path.createdAt) !== clock.today) return false;
  if (items.some((i) => i.status === 'done' && i.updatedAt >= path.createdAt)) return false;
  return !clock.notes.some((n) => n.createdAt >= path.createdAt);
}
