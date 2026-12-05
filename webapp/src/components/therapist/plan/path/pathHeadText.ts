// Тихие строки раскладки «По фазам»: статус пути над лентой и подписи листов фаз.
import { dateStringMs, shiftCalendarDay } from '../../../../../../shared/src/utils/calendarDate';
import type { PathPhase } from '../../../../../../shared/src/therapy/path/pathModel';
import { dayMonth, formatPhaseRange, type PhaseRow } from './pathView';
import { phaseItemsLabel } from './phaseItemsLabel';

const DAY_MS = 24 * 60 * 60 * 1000;

/** «Путь с 1 сент». */
export const pathSince = (startDate: string): string => `Путь с ${dayMonth(startDate)}`;

/** «14-я неделя из 40»: неделя от старта; срок пути известен, только если он есть у каждой фазы. До старта — null. */
export function pathWeekText(startDate: string, phases: readonly Pick<PathPhase, 'weeks'>[], today: string): string | null {
  const days = Math.round((dateStringMs(today) - dateStringMs(startDate)) / DAY_MS);
  if (!Number.isFinite(days) || days < 0) return null;
  const week = Math.floor(days / 7) + 1;
  const total = phases.length > 0 && phases.every((p) => p.weeks != null) ? phases.reduce((n, p) => n + (p.weeks ?? 0), 0) : null;
  return total != null && week <= total ? `${week}-я неделя из ${total}` : `${week}-я неделя`;
}

/** Слово статуса фазы в подписи листа: «Фаза 2 · идёт сейчас». */
export const phaseStatusWord = (row: PhaseRow): string => (row.done ? 'пройдена' : row.current ? 'идёт сейчас' : 'впереди');

const doneOf = (row: PhaseRow) => (row.progress && row.progress.total > 0 ? `сделано ${row.progress.done} из ${row.progress.total}` : null);

/** Подпись листа фазы: пройденная — «1 — 28 сент · сделано 2 из 2», текущая — «до 21 дек», впереди — «с 22 дек · 24 нед. · 1 пункт». */
export function phaseSheetSub(row: PhaseRow): string {
  const { dates } = row;
  if (row.done) return [dates ? formatPhaseRange(dates) : null, doneOf(row)].filter(Boolean).join(' · ');
  if (row.current) return [dates ? `до ${dayMonth(shiftCalendarDay(dates.end, -1))}` : null, doneOf(row)].filter(Boolean).join(' · ');
  return [
    dates ? `с ${dayMonth(dates.start)}` : null,
    row.phase.weeks != null ? `${row.phase.weeks} нед.` : null,
    row.items.length > 0 ? phaseItemsLabel(row.items.length) : null,
  ].filter(Boolean).join(' · ');
}
