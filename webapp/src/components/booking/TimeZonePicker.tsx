import { useState } from 'react';
import { TIME_ZONE_OPTIONS } from '../../../../shared/src/utils/timeZoneNames';
import { VY, type Tr } from './slotsCopy';

const linkSt: React.CSSProperties = {
  background: 'none', border: 'none', padding: 0, fontSize: '0.75rem',
  color: 'var(--text-faint)', textDecoration: 'underline', cursor: 'pointer', fontFamily: 'inherit',
};
/** Зона ≥44 без смены вида; вниз не дальше 8px (отступ абзаца) — чипы времени не перекрыты, остальное вверх. */
const hitSt: React.CSSProperties = { ...linkSt, padding: '24px 8px 8px', margin: '-24px -8px -8px', position: 'relative' };

/**
 * «не ваш часовой пояс?» — раскрывает выбор из словаря популярных поясов.
 * Ручной выбор перерисовывает ленту слотов (родитель держит state).
 */
export function TimeZonePicker({ tz, onChange, tr = VY }: { tz: string; onChange: (tz: string) => void; tr?: Tr }) {
  const [open, setOpen] = useState(false);

  if (!open) {
    return (
      <button type="button" style={hitSt} onClick={() => setOpen(true)}>
        {tr('не твой часовой пояс?', 'не ваш часовой пояс?')}
      </button>
    );
  }

  return (
    <label style={{ display: 'inline-flex', flexDirection: 'column', gap: 4, fontSize: '0.75rem', color: 'var(--text-faint)' }}>
      Часовой пояс
      <select
        value={tz}
        onChange={(e) => onChange(e.target.value)}
        style={{
          minHeight: 44, padding: '8px 10px', fontSize: '0.875rem', fontFamily: 'inherit',
          borderRadius: 'var(--r-12)', border: '1.5px solid var(--line-strong)',
          background: 'var(--bg)', color: 'var(--text)',
        }}
      >
        {!TIME_ZONE_OPTIONS.some((o) => o.tz === tz) && <option value={tz}>{tz}</option>}
        {TIME_ZONE_OPTIONS.map((o) => (
          <option key={o.tz} value={o.tz}>{o.label}</option>
        ))}
      </select>
    </label>
  );
}
