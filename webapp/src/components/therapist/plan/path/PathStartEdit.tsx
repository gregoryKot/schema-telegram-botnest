import { useState } from 'react';
import { DateField } from '../../../DateField';
import { isCalendarDate } from '../../../../../../shared/src/utils/calendarDate';

/** «Изменить старт»: поле даты и «Сохранить»; true — сохранено, форма закрывается. */
export function PathStartEdit({ startDate, busy, onSave, onClose }: {
  startDate: string; busy: boolean; onSave: (startDate: string) => Promise<boolean>; onClose: () => void;
}) {
  const [value, setValue] = useState(startDate);
  const save = async () => {
    if (!isCalendarDate(value) || busy) return;
    if (value === startDate || (await onSave(value))) onClose();
  };
  return (
    <div className="ph-start">
      <div className="ph-date">
        <span className="ds-label">Старт пути</span>
        <DateField label="Старт пути" value={value} onChange={setValue} />
      </div>
      <button type="button" className="ds-btn ds-btn--sm ph-quiet" disabled={!isCalendarDate(value) || busy} aria-busy={busy || undefined} onClick={() => void save()}>Сохранить</button>
      <button type="button" className="ds-btn ds-btn--sm ds-btn--secondary ph-quiet" disabled={busy} onClick={onClose}>Отмена</button>
    </div>
  );
}
