import { LineTabs } from '../LineTabs';
import { useIsMobile } from '../useIsMobile';
import type { RosterStatus } from './rosterModel';

// Подписи на телефоне короче: четыре длинные не влезают в 343px одной линией.
const FILTERS: readonly { id: RosterStatus; label: string; short: string }[] = [
  { id: 'all', label: 'Все', short: 'Все' },
  { id: 'today', label: 'Сегодня встреча', short: 'Сегодня' },
  { id: 'attention', label: 'Требуют внимания', short: 'Внимание' },
  { id: 'virtual', label: 'Офлайн', short: 'Офлайн' },
];

/** Фильтр по состоянию — тихий текстовый переключатель «Все · Сегодня встреча · …»: выбранный — основным цветом с линией снизу. */
export function StatusFilter({ value, onChange }: { value: RosterStatus; onChange: (s: RosterStatus) => void }) {
  const phone = useIsMobile();
  const tabs = FILTERS.map((f) => ({ id: f.id, label: phone ? f.short : f.label }));
  return <LineTabs look="quiet" label="Состояние клиента" className="lt-quiet--mark" tabs={tabs} value={value} onPick={onChange} />;
}
