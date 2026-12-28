// Полоса вкладок карточки клиента: пять верхних (без аккаунта и записей — четыре) и второй ряд внутри
// «Схем и плана». Слаги адреса и тип вкладки прежние (clientTabRoute.ts).
import type { ClientDetail, ClientTab } from './clientSheetTypes';
import { isVirtualClient } from '../../../../shared/src/therapy/clientSheetHelpers';
import { todayStr } from '../../utils/format';
import { buildNoteItems, splitByMeeting } from './notesModel';
import { latestNote } from './overviewWorkModel';
import { splitTasks } from './tasksTabModel';

export type TopTab = 'overview' | 'sessions' | 'tasks' | 'case' | 'client_notes';
export const TOP_TABS: [TopTab, string][] = [
  ['overview', 'Обзор'], ['sessions', 'Сессии'], ['tasks', 'Задания'], ['case', 'Схемы и план'], ['client_notes', 'Записи'],
];
export const CASE_TABS: [ClientTab, string][] = [
  ['concept', 'Концептуализация'], ['plan', 'План'], ['mode_map', 'Карты'], ['ysq', 'Тест'],
];

/** Место в ряду подвкладок, куда вкладка кладёт своё «⋯». */
export const CASE_ROW_END = 'tk-subtabs-end';

export function topTabOf(tab: ClientTab): TopTab {
  return tab === 'overview' || tab === 'sessions' || tab === 'tasks' || tab === 'client_notes' ? tab : 'case';
}

export type AccessSource = Partial<Pick<ClientDetail, 'selectedClient' | 'clientData' | 'clientDiary' | 'clientSchemaNotesData' | 'clientModeNotesData'>>;

/** Тест и записи есть у клиента с аккаунтом; без аккаунта — только если данные уже лежат в карточке. */
export function clientTabAccess(d: AccessSource): { test: boolean; notes: boolean } {
  const virtual = !!d.selectedClient && isVirtualClient(d.selectedClient);
  const records = (d.clientDiary?.length ?? 0) + (d.clientSchemaNotesData?.length ?? 0) + (d.clientModeNotesData?.length ?? 0);
  return { test: !virtual || (d.clientData?.ysqHistory?.length ?? 0) > 0, notes: !virtual || records > 0 };
}

/** Вкладка из адреса, которой у этого клиента нет: тест — в концептуализацию (схемы отмечаются там), записи — на «Обзор». */
export function resolveClientTab(tab: ClientTab, access: { test: boolean; notes: boolean }): ClientTab {
  if (tab === 'ysq' && !access.test) return 'concept';
  if (tab === 'client_notes' && !access.notes) return 'overview';
  return tab;
}

/** Числа у вкладок: открытые задания и записи клиента после прошлой встречи. */
export function clientTabCounts(d: Pick<ClientDetail, 'clientTasks' | 'clientDiary' | 'notes'>, today: string = todayStr()): Partial<Record<TopTab, number>> {
  const day = latestNote(d.notes)?.date ?? null;
  return {
    tasks: splitTasks(d.clientTasks, today).open.length,
    client_notes: splitByMeeting(buildNoteItems(d.clientDiary, [], []), day).after.length,
  };
}

/** Ноль не показываем; больше 99 — «99+». */
export function tabCountLabel(n: number | undefined): number | '99+' | null {
  if (!n) return null;
  return n > 99 ? '99+' : n;
}

/** Первый ряд вкладок клиента: без записей и аккаунта «Записей» нет. */
export function topTabList(d: AccessSource & Parameters<typeof clientTabCounts>[0] & { tabLoading?: boolean; loadFailed?: boolean }) {
  const access = clientTabAccess(d);
  const counts = clientTabCounts(d);
  const count = (id: TopTab) => {
    if (id !== 'tasks' && id !== 'client_notes') return tabCountLabel(counts[id]);
    if (d.tabLoading) return 'wait' as const;
    // Данные не пришли — числа не знаем: «—» держит место, и вкладки не едут.
    return tabCountLabel(counts[id]) ?? (d.loadFailed ? '—' as const : null);
  };
  return TOP_TABS.filter(([id]) => id !== 'client_notes' || access.notes).map(([id, label]) => ({ id, label, count: count(id) }));
}

/** «Схемы и план» открываются концептуализацией; повторный тап вложенную вкладку не меняет. */
export function pickTopTab(id: TopTab, current: TopTab, set: (t: ClientTab) => void): void {
  if (id !== 'case') set(id);
  else if (current !== 'case') set('concept');
}
