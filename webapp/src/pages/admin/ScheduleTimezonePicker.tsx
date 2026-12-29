// Пояс расписания: в нём задаются и показываются окна приёма. Смена пояса
// переводит все недельные правила на сервере с сохранением реального времени.
import { useCallback, useState } from 'react';
import { api } from '../../api';
import { useAsyncData } from '../../hooks/useAsyncData';
import { timezoneLabel, timezoneOptions } from '../../../../shared/src/settings/timezones';

export function ScheduleTimezonePicker({ adminKey, onSaved }: { adminKey: string; onSaved: () => void }) {
  const fetcher = useCallback(() => api.adminGetScheduleTimezone(adminKey), [adminKey]);
  const { data, reload } = useAsyncData<{ timezone: string } | null>(fetcher, null, adminKey);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const current = data?.timezone ?? null;
  const change = async (timezone: string) => {
    if (timezone === current) return;
    setError(null);
    setSaving(true);
    try {
      await api.adminSetScheduleTimezone(adminKey, timezone);
      await reload();
      onSaved();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Не удалось сменить пояс');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="u-mb16">
      <label style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 'var(--space-8)', font: 'var(--type-caption)', color: 'var(--text)' }}>
        Пояс расписания
        <select
          className="ds-input ds-input--sm"
          value={current ?? ''}
          disabled={!current || saving}
          onChange={(e) => void change(e.target.value)}
        >
          {!current && <option value="">—</option>}
          {timezoneOptions(current).map((o) => <option key={o.iana} value={o.iana}>{o.label}</option>)}
        </select>
      </label>
      <p style={{ font: 'var(--type-caption)', color: 'var(--text-muted)', margin: '6px 0 0' }}>
        {current ? `Время окон — по поясу: ${timezoneLabel(current)}. ` : ''}
        При смене пояса окна пересчитаются, у клиентов время приёма не сдвинется.
      </p>
      {error && <p role="alert" style={{ color: 'var(--accent-red)', font: 'var(--type-caption)', margin: '6px 0 0' }}>{error}</p>}
    </div>
  );
}
