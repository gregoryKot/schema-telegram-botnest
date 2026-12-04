import { useState } from 'react'; import { DateField } from '../../../DateField';
import { isCalendarDate } from '../../../../../../shared/src/utils/calendarDate';
import { todayStr } from '../../../../../../shared/src/utils/format';
import type { PathPhase } from '../../../../../../shared/src/therapy/path/pathModel';
import { pathSince, pathWeekText } from './pathHeadText';

interface Props {
  startDate: string;
  phases: readonly PathPhase[];
  busy: boolean;
  /** true — сохранено, поле закрывается. */
  onSave: (startDate: string) => Promise<boolean>;
}

/** Статус пути в тихой строке: «Путь с 1 сент · 14-я неделя из 40 · Изменить старт»; «Изменить старт» раскрывает поле даты. */
export function PathStartEdit({ startDate, phases, busy, onSave }: Props) {
  const [value, setValue] = useState<string | null>(null);
  const save = async () => {
    if (value == null || !isCalendarDate(value) || busy) return;
    if (value === startDate || (await onSave(value))) setValue(null);
  };
  if (value == null) {
    const week = pathWeekText(startDate, phases, todayStr());
    return (
      <>
        <span>{pathSince(startDate)}</span>
        {week && <><span className="tcp-status-dot" aria-hidden /><span>{week}</span></>}
        <button type="button" className="ds-link tcp-status-act" onClick={() => setValue(startDate)}>Изменить старт</button>
      </>
    );
  }
  return (
    <div className="ph-start">
      <div className="ph-date">
        <span className="ds-label">Старт пути</span>
        <DateField label="Старт пути" value={value} onChange={setValue} />
      </div>
      <button type="button" className="ds-btn ds-btn--sm ph-quiet" disabled={!isCalendarDate(value) || busy} aria-busy={busy || undefined} onClick={() => void save()}>Сохранить</button>
      <button type="button" className="ds-btn ds-btn--sm ds-btn--secondary ph-quiet" disabled={busy} onClick={() => setValue(null)}>Отмена</button>
    </div>
  );
}
