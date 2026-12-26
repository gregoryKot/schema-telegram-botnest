// Что показывать на вкладке: идущая и открытая фаза, лист сессии, списки и подписи.
import { fillSession, sessionCandidates } from '../../../../../../shared/src/therapy/path/fillSession';
import type { PlanItem } from '../../../../../../shared/src/therapy/plan/planItem';
import { formatDateString } from '../../../../../../shared/src/utils/calendarDate';
import { upcomingSession } from '../../../../../../shared/src/therapy/upcomingSession';
import type { PhaseRow, PathView } from '../path/pathView';
import { autoRoom, sheetItems, type SheetClock } from './sessionModel';
import { pickEntry } from './pickEntry';
import { repeatLead } from './sheetText';
import type { ListEntry } from './PlanListRow';
import type { PlanDeps } from './planDeps';

export const titleOfAddress = ({ texts, tr }: PlanDeps) => (address: string): string | null =>
  texts?.resolveAddress(address, tr)?.articleTitle ?? null;

export function sessionEyebrow(first: boolean, clock: SheetClock): string {
  if (first) return 'На первой сессии';
  const date = upcomingSession(clock.nextSession, clock.meetingDays, clock.today);
  return date ? `На сессии ${formatDateString(date.slice(0, 10), { day: 'numeric', month: 'long' })}` : 'На ближайшей сессии';
}

export function boardModel(view: PathView | null, picked: number | null, items: PlanItem[], clock: SheetClock, deps: PlanDeps) {
  const working = view?.rows[view.openIndex] ?? null;
  const shown = view?.rows.find((r) => r.phase.id === picked) ?? working;
  const onSheet = sheetItems(items, clock, working?.phase.id ?? null);
  const onIds = new Set(onSheet.map((i) => i.id));
  const titleOf = titleOfAddress(deps);
  const inputOf = (row: PhaseRow | null) => ({ phaseId: row?.phase.id ?? null, tpl: row?.tpl ?? null, items, titleOf });
  const candidates = sessionCandidates(inputOf(working));
  // пустой лист предлагает первые два дела — в списках под ним они не повторяются
  const offers = onSheet.every((i) => i.status === 'done') ? candidates.slice(0, 2) : [];
  const offered = new Set(offers.map((p) => (p.kind === 'item' ? `i${p.item.id}` : `n${p.seed.text}`)));
  const allDone = !!working && onSheet.every((i) => i.status === 'done') && candidates.length === 0 && working.items.some((i) => i.status === 'done');
  const finished = !!view && view.rows.length > 0 && !working;
  let done: { title: string; lead: string } | null = null;
  if (allDone && working) done = { title: 'Всё из этой фазы сделано', lead: repeatLead(working.tpl?.transition.length ?? 0, working.openCriteria) };
  else if (finished) done = { title: 'Все фазы пройдены', lead: 'Дела для встреч можно добавить своими словами.' };

  // Колонка открытой фазы: её пункты вне листа и дела шаблона, которых ещё нет в плане.
  const isWorking = !!shown && shown === working;
  const entryOf = (item: PlanItem, phaseId: number | null): ListEntry => {
    const entry: ListEntry = { key: `i${item.id}`, text: item.text, item };
    const take = () => void deps.plan.take([{ kind: 'item', item }], phaseId);
    if (item.status === 'active') return entry;
    if (item.status === 'done') return { ...entry, action: { label: '+ повторить', run: take }, hideWord: allDone && isWorking };
    if (item.status === 'dropped') return { ...entry, action: { label: 'вернуть', run: () => void deps.plan.setStatus(item, 'planned') } };
    return { ...entry, ...pickEntry({ kind: 'item', item }, phaseId, deps) };
  };
  // свои — раньше предложенных шаблоном, «отложено» и «не нужно» — в конце
  const rank = (e: ListEntry) => (e.item?.status === 'postponed' || e.item?.status === 'dropped' ? 2 : e.item ? 0 : 1);
  const ordered = (list: ListEntry[]) => [...list].sort((a, b) => rank(a) - rank(b));
  // отмеченное, что стоит на листе, в колонке не повторяется
  const phaseEntries = !shown ? [] : ordered([
    ...shown.items.filter((i) => !isWorking || !onIds.has(i.id)).map((i) => entryOf(i, shown.phase.id)),
    ...(shown.done ? [] : sessionCandidates(inputOf(shown)).filter((c) => c.kind === 'new').map((c) => pickEntry(c, shown.phase.id, deps))),
  ]);
  const loose = ordered((view ? view.unphased : [...items].sort((a, b) => a.position - b.position))
    .filter((i) => !onIds.has(i.id))
    .map((i) => entryOf(i, i.phaseId)));

  const unoffered = (list: ListEntry[]) => list.filter((e) => !offered.has(e.key));
  const listTitle = !isWorking ? 'Пункты фазы' : allDone ? 'Сделано в этой фазе' : 'Ещё в этой фазе';
  /** Первые дела фазы, в которую переходят: если своих в ней ещё нет и лист не полон. */
  const fillFor = (row: PhaseRow) => {
    const room = items.some((i) => i.status === 'active' && i.phaseId === row.phase.id) ? 0 : autoRoom(items);
    return room > 0 ? fillSession(inputOf(row), room) : [];
  };
  return { working, shown, isWorking, onSheet, candidates, offers, done, phaseEntries: isWorking ? unoffered(phaseEntries) : phaseEntries, loose: unoffered(loose), listTitle, fillFor };
}
