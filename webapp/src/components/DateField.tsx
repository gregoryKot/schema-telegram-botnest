import { dateFieldLabel } from './dateFieldLabel'; import { utcCalendarDay } from '../../../shared/src/utils/calendarDate';

/**
 * Поле даты с подписью по-русски («26 ноября»): нативный input прозрачен поверх подписи — выбор тем же
 * календарём устройства, а формат не зависит от языка браузера. Момент ISO — днём UTC (№25), иначе поле пусто.
 */
export function DateField({ value, onChange, label, max }: {
  value: string; onChange: (value: string) => void; label: string; max?: string;
}) { const day = value && utcCalendarDay(value);
  return (
    <label className="ds-date">
      <span aria-hidden="true">{dateFieldLabel(day)}</span>
      <input type="date" lang="ru" className="ds-date-input" aria-label={label} value={day} max={max}
        onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}
