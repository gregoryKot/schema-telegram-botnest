// Лист пути клиента для печати на супервизию (#1522): фазы с датами, пункты со статусами и «работали…».
// Минимум персональных данных: только первое слово имени, без контактов, заметок сессий и заметок фаз.
import type { PlanItem } from '../../../../../../shared/src/therapy/plan/planItem';
import type { TherapyPath } from '../../../../../../shared/src/therapy/path/pathModel';
import type { PathTemplate } from '../../../../../../shared/src/therapy/path/templates';
import { planWorkLine, type PlanWorkSummary } from '../../../../../../shared/src/therapy/plan/planWork';
import { clientOwnName, type ClientNameSource } from '../../../../../../shared/src/therapy/clientInitials';
import { formatDateString } from '../../../../../../shared/src/utils/calendarDate';
import { todayStr } from '../../../../../../shared/src/utils/format';
import { statusLabel } from '../planModel';
import { buildPathView, formatPhaseRange, type PhaseRow } from './pathView';

export interface PrintItem { text: string; status: string; work: string | null }

export interface PrintPhase {
  title: string;
  /** «12 янв — 9 фев · 4 нед.», у завершённой — только даты; без срока — null. */
  term: string | null;
  state: 'завершена' | 'идёт' | 'впереди';
  goal: string | null;
  items: PrintItem[];
}

export interface PathPrintSheet {
  client: string;
  start: string;
  printedOn: string;
  phases: PrintPhase[];
  unphased: PrintItem[];
}

const longDate = (day: string) => formatDateString(day, { day: 'numeric', month: 'long', year: 'numeric' });

/** Первое слово подписи клиента: фамилия на лист не попадает; без имени — «Клиент». */
export function printClientName(c: ClientNameSource): string {
  return clientOwnName(c)?.split(/\s+/)[0] ?? 'Клиент';
}

function printItems(items: readonly PlanItem[], work: ReadonlyMap<number, PlanWorkSummary>): PrintItem[] {
  return items.map((i) => {
    const w = work.get(i.id);
    return { text: i.text, status: statusLabel(i.status), work: w ? planWorkLine(w) : null };
  });
}

function phaseTerm(row: PhaseRow): string | null {
  if (!row.dates) return null;
  if (row.done || row.phase.weeks == null) return formatPhaseRange(row.dates);
  return `${formatPhaseRange(row.dates)} · ${row.phase.weeks} нед.`;
}

export function buildPathPrintSheet(
  client: ClientNameSource, path: TherapyPath, items: readonly PlanItem[],
  work: ReadonlyMap<number, PlanWorkSummary>, templates: readonly PathTemplate[], today: string = todayStr(),
): PathPrintSheet {
  const view = buildPathView(path, items, templates, today);
  return {
    client: printClientName(client),
    start: longDate(path.startDate),
    printedOn: longDate(today),
    phases: view.rows.map((row) => ({
      title: `${row.index + 1}. ${row.phase.name}`,
      term: phaseTerm(row),
      state: row.done ? 'завершена' : row.current ? 'идёт' : 'впереди',
      goal: row.phase.goal?.trim() || null,
      items: printItems(row.items, work),
    })),
    unphased: printItems(view.unphased, work),
  };
}
