// Что показывать на вкладке: идущая и открытая фаза, лист сессии, списки и подписи.
import { fillSession, sessionCandidates } from '../../../../../../shared/src/therapy/path/fillSession';
import type { PlanItem } from '../../../../../../shared/src/therapy/plan/planItem';
import { formatDateString } from '../../../../../../shared/src/utils/calendarDate';
import { upcomingSession } from '../../../../../../shared/src/therapy/upcomingSession';
import type { PhaseRow, PathView } from '../path/pathView';
import { sheetItems, type SheetClock } from './sessionModel';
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
  const onSheet = sheetItems(items, clock);
  const onIds = new Set(onSheet.map((i) => i.id));
  const titleOf = titleOfAddress(deps);
  const inputOf = (row: PhaseRow | null) => ({ phaseId: row?.phase.id ?? null, tpl: row?.tpl ?? null, items, titleOf });
  const candidates = sessionCandidates(inputOf(working));
  // пустой лист предлагает первые два дела — в списках под ним они не повторяются
  const offers = onSheet.length === 0 ? candidates.slice(0, 2) : [];
  const offered = new Set(offers.map((p) => (p.kind === 'item' ? `i${p.item.id}` : `n${p.seed.text}`)));
  const allDone = !!working && onSheet.length === 0 && candidates.length === 0 && working.items.some((i) => i.status === 'done');
  const finished = !!view && view.rows.length > 0 && !working;
  let done: { title: string; lead: string } | null = null;
  if (allDone && working) done = { title: 'Всё из этой фазы сделано', lead: repeatLead(working.tpl?.transition.length ?? 0, working.openCriteria) };
  else if (finished) done = { title: 'Все фазы пройдены', lead: 'Дела для встреч можно добавить своими словами.' };

  // Колонка открытой фазы: её пункты вне листа и дела шаблона, которых ещё нет в плане.
  const isWorking = !!shown && shown === working;
  const phaseEntries: ListEntry[] = !shown ? [] : [
    ...shown.items.filter((i) => !isWorking || !onIds.has(i.id)).map((item): ListEntry => {
      const entry: ListEntry = { key: `i${item.id}`, text: item.text, item };
      if (item.status === 'active') return entry;
      if (item.status !== 'done') return { ...entry, ...pickEntry({ kind: 'item', item }, shown.phase.id, deps) };
      return allDone && isWorking
        ? { ...entry, action: { label: '+ повторить', run: () => void deps.plan.take([{ kind: 'item', item }], shown.phase.id) } }
        : entry;
    }),
    ...(shown.done ? [] : sessionCandidates(inputOf(shown)).filter((c) => c.kind === 'new').map((c) => pickEntry(c, shown.phase.id, deps))),
  ];
  const loose: ListEntry[] = (view ? view.unphased : [...items].sort((a, b) => a.position - b.position))
    .filter((i) => !onIds.has(i.id))
    .map((item) => (item.status === 'done' || item.status === 'active'
      ? { key: `i${item.id}`, text: item.text, item }
      : pickEntry({ kind: 'item', item }, item.phaseId, deps)));

  const unoffered = (list: ListEntry[]) => list.filter((e) => !offered.has(e.key));
  const listTitle = !isWorking ? 'Пункты фазы' : allDone ? 'Сделано в этой фазе' : 'Ещё в этой фазе';
  /** Первые дела фазы, в которую переходят: только если своих «на сессию» в ней ещё нет. */
  const fillFor = (row: PhaseRow) => (items.some((i) => i.status === 'active' && i.phaseId === row.phase.id) ? [] : fillSession(inputOf(row)));
  return { working, shown, isWorking, onSheet, candidates, offers, done, phaseEntries: isWorking ? unoffered(phaseEntries) : phaseEntries, loose: unoffered(loose), listTitle, fillFor };
}
