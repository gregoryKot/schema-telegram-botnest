// Тихие строки раскладки «По фазам»: статус пути над лентой и подписи фаз — у листа текущей и у свёрнутых.
import { dateStringMs } from '../../../../../../shared/src/utils/calendarDate';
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

/** Порядок ленты: лист текущей фазы первым, остальные свёрнутые — по порядку пути. */
export const phaseTrackOrder = (rows: readonly PhaseRow[]): PhaseRow[] =>
  [...rows.filter((r) => r.current), ...rows.filter((r) => !r.current)];

const done = (row: PhaseRow, prefix: string) =>
  row.progress && row.progress.total > 0 ? `${prefix}${row.progress.done} из ${row.progress.total}` : null;

/** Мета листа текущей фазы: «12 нед. · 29 сент — 21 дек · сделано 0 из 2». */
export function phaseLeafMeta(row: PhaseRow): string {
  return [row.phase.weeks != null ? `${row.phase.weeks} нед.` : null, row.dates ? formatPhaseRange(row.dates) : null, done(row, 'сделано ')]
    .filter(Boolean).join(' · ');
}

/** Подпись свёрнутой фазы: пройденная — «пройдена · даты · 2 из 2», впереди — «с 22 дек · 24 нед. · 1 пункт». */
export function phaseFoldSub(row: PhaseRow): string {
  const parts = row.done
    ? ['пройдена', row.dates ? formatPhaseRange(row.dates) : null, done(row, '')]
    : [
      row.dates ? `с ${dayMonth(row.dates.start)}` : null,
      row.phase.weeks != null ? `${row.phase.weeks} нед.` : null,
      row.items.length > 0 ? phaseItemsLabel(row.items.length) : null,
    ];
  return parts.filter(Boolean).join(' · ');
}
