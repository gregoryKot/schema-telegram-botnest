import { useState, useEffect, useCallback } from 'react';
import { api } from '../../api';
import type { AdminBooking } from '../../api';
import { bookingContactLine } from './bookingContactLine';
import { BookingMeetingLink } from './BookingMeetingLink';
import { needsConfirmFinish } from './confirmFinish';
import { card, btn, btnGhost } from './shared';
import { useSaveFeedback } from './useSaveFeedback';

const fmtTime = new Intl.DateTimeFormat('ru-RU', { timeZone: 'Europe/Moscow', weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

type Filter = 'upcoming' | 'cancelled' | 'past' | 'all';
const FILTERS: { id: Filter; label: string }[] = [
  { id: 'upcoming', label: 'Будущие' },
  { id: 'cancelled', label: 'Отменённые' },
  { id: 'past', label: 'Прошедшие' },
  { id: 'all', label: 'Все' },
];

/** Админка записей: список по фильтру, «Подтвердить», «Доделать» (confirmFinish.ts) и «Отменить» (в любой срок). */
export function BookingsManager({ adminKey }: { adminKey: string }) {
  const [filter, setFilter] = useState<Filter>('upcoming');
  const [bookings, setBookings] = useState<AdminBooking[]>([]);
  // Сбой ≠ пусто: «Записей нет.» на отказе — ложь: мог быть неверный ключ или сеть.
  const [bookingsFailed, setBookingsFailed] = useState(false);
  const { guard, feedback } = useSaveFeedback({ saved: 'Готово ✓' });

  const load = useCallback(() => {
    setBookingsFailed(false);
    api.adminListBookings(adminKey, filter).then(setBookings).catch(() => setBookingsFailed(true));
  }, [adminKey, filter]);
  // Действие над бронью: ошибка видна текстом (раньше промис без catch уходил
  // в unhandledRejection, и владелец не видел, что ничего не произошло).
  const act = (failPrefix: string, run: () => Promise<unknown>) =>
    guard(async () => { await run(); load(); }, failPrefix);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- намеренно: загрузка/сброс состояния при монтировании или смене зависимости (fetch-эффект); рефактор на key/data-layer — отдельная задача
  useEffect(() => { load(); }, [load]);

  return (
    <section style={card}>
      <h2 style={{ fontFamily: 'var(--serif)', fontSize: 26, fontWeight: 400, letterSpacing: '-0.01em', color: 'var(--text)', marginTop: 0, marginBottom: 14 }}>Записи</h2>
      <div style={{ display: 'flex', gap: 6, marginBottom: 16, flexWrap: 'wrap' }}>
        {FILTERS.map(f => (
          <button key={f.id} onClick={() => setFilter(f.id)} style={{
            padding: '6px 14px', fontSize: 13, fontWeight: 600, fontFamily: 'inherit', cursor: 'pointer', borderRadius: 'var(--r-8)',
            background: filter === f.id ? 'var(--accent)' : 'transparent', color: filter === f.id ? 'var(--on-accent)' : 'var(--text-sub)',
            border: `1.5px solid ${filter === f.id ? 'var(--accent)' : 'var(--line-strong)'}`,
          }}>{f.label}</button>
        ))}
      </div>
      {feedback}
      {/* Сбой ≠ пусто: «Записей нет.» — только на реально пустом ответе. */}
      {bookingsFailed && <p role="alert" style={{ color: 'var(--accent-red)', fontSize: 14 }}>Не удалось загрузить записи — возможно, неверный админ-ключ или нет соединения.</p>}
      {!bookingsFailed && bookings.length === 0 && <p className="u-faint14">Записей нет.</p>}
      {bookings.map(b => (
        <div key={b.id} style={{ padding: '12px 0', borderBottom: '1px solid var(--line)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-10)', flexWrap: 'wrap' }}>
            <strong style={{ color: 'var(--text)', fontSize: 14 }}>{fmtTime.format(new Date(b.startsAt))} МСК</strong>
            <span style={{ fontSize: 12, padding: '2px 8px', borderRadius: 'var(--r-4)', background: statusBg(b.status), color: '#fff' }}>{statusLabel(b.status)}</span>
            <span className="u-flex1" />
            {b.status === 'HELD' && <button style={{ ...btn, padding: '5px 12px', fontSize: 13 }} onClick={() => act('Не удалось подтвердить запись', () => api.adminConfirm(adminKey, b.id))}>Подтвердить</button>}
            {needsConfirmFinish(b) && <button style={{ ...btn, padding: '5px 12px', fontSize: 13 }} onClick={() => act('Не удалось доделать запись', () => api.adminConfirm(adminKey, b.id))}>Доделать</button>}
            {b.status !== 'CANCELLED' && b.status !== 'COMPLETED' && <button style={{ ...btnGhost, padding: '5px 12px', fontSize: 13, color: 'var(--accent-red)' }} onClick={() => act('Не удалось отменить запись', () => api.adminCancel(adminKey, b.id))}>Отменить</button>}
          </div>
          <div style={{ fontSize: 14, color: 'var(--text-sub)', marginTop: 6 }}>{bookingContactLine(b)}</div>
          {needsConfirmFinish(b) && <div style={{ fontSize: 13, color: 'var(--accent-red)', marginTop: 6 }}>Подтверждена, но ссылка на встречу и календарь ещё не готовы. «Доделать» повторит только то, что не прошло; клиенту ничего не уйдёт.</div>}
          <BookingMeetingLink meetingUrl={b.meetingUrl} />
        </div>
      ))}
    </section>
  );
}

function statusLabel(s: string) { return { HELD: 'Ожидает', CONFIRMED: 'Подтверждена', CANCELLED: 'Отменена', COMPLETED: 'Завершена' }[s] ?? s; }
function statusBg(s: string) { return { HELD: 'var(--c-amber)', CONFIRMED: 'var(--accent)', CANCELLED: '#999', COMPLETED: 'var(--accent-green)' }[s] ?? '#999'; }
