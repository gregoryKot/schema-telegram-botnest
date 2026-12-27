import { LineTabs } from '../LineTabs';
import type { RosterStatus } from './rosterModel';

const FILTERS: readonly { id: RosterStatus; label: string }[] = [
  { id: 'all', label: 'Все' },
  { id: 'attention', label: 'Внимание' },
  { id: 'today', label: 'Сегодня' },
  { id: 'virtual', label: 'Без приложения' },
];

/** Фильтр по состоянию — вкладки с числом клиентов (null — ещё грузятся), лента прокручивается на телефоне (как вкладки Справочника). */
export function StatusFilter({ value, onChange, counts }: {
  value: RosterStatus; onChange: (s: RosterStatus) => void; counts: Record<RosterStatus, number> | null;
}) {
  const tabs = FILTERS.map((f) => ({ id: f.id, label: f.label, count: counts ? counts[f.id] : 'wait' as const }));
  return <LineTabs look="scroll" label="Состояние клиента" tabs={tabs} value={value} onPick={onChange} />;
}
