// Шаг начала слотов: как часто в окне приёма начинаются варианты времени.
// После брони клиента следующий слот сразу; зазор — только после личных событий.
import { useCallback, useState } from 'react';
import { api } from '../../api';
import { useAsyncData } from '../../hooks/useAsyncData';

const SLOT_STEP_OPTIONS = [15, 30, 60] as const;

export function ScheduleSlotStepPicker({ adminKey, onSaved }: { adminKey: string; onSaved: () => void }) {
  const fetcher = useCallback(() => api.adminGetSlotStep(adminKey), [adminKey]);
  const { data, reload } = useAsyncData<{ stepMin: number } | null>(fetcher, null, adminKey);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const current = data?.stepMin ?? null;
  const change = async (stepMin: number) => {
    if (stepMin === current) return;
    setError(null);
    setSaving(true);
    try {
      await api.adminSetSlotStep(adminKey, stepMin);
      await reload();
      onSaved();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Не удалось сменить шаг');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="u-mb16">
      <label style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 'var(--space-8)', font: 'var(--type-caption)', color: 'var(--text)' }}>
        Начало сессий каждые
        <select
          className="ds-input ds-input--sm"
          value={current ?? ''}
          disabled={current == null || saving}
          onChange={(e) => void change(Number(e.target.value))}
        >
          {current == null && <option value="">—</option>}
          {SLOT_STEP_OPTIONS.map((m) => <option key={m} value={m}>{m} мин</option>)}
        </select>
      </label>
      <p style={{ font: 'var(--type-caption)', color: 'var(--text-muted)', margin: '6px 0 0' }}>
        Мельче шаг — больше вариантов времени у клиентов, но в день может поместиться меньше сессий: запись на 9:30 оставляет 9:00–9:30 пустым.
      </p>
      {error && <p role="alert" style={{ color: 'var(--accent-red)', font: 'var(--type-caption)', margin: '6px 0 0' }}>{error}</p>}
    </div>
  );
}
