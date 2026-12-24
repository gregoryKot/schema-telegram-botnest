import { useState, useCallback } from 'react';
import { useReportedData } from '../../hooks/useAsyncData';
import { PaperAlert } from '../../components/paper/PaperAlert';
import { SkeletonLines } from '../../components/Skeleton';
import { api } from '../../api';
import type { AdminBooking } from '../../api';
import { bookingContactLine } from './bookingContactLine';
import { BookingMeetingLink } from './BookingMeetingLink';
import { needsConfirmFinish } from './confirmFinish';
import { card, btn, btnGhost } from './shared';
import { useSaveFeedback } from './useSaveFeedback';
import { formatMoment } from '../../../../shared/src/utils/dateText';
const fmtTime = (at: Date) => formatMoment(at, { timeZone: 'Europe/Moscow', weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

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
  const fetcher = useCallback(() => api.adminListBookings(adminKey, filter), [adminKey, filter]);
  // Сбой ≠ пусто: «Записей нет.» на отказе — ложь: мог быть неверный ключ или сеть.
  const { data: bookings, failed, reload, retry } = useReportedData<AdminBooking[] | null>('admin.bookings', fetcher, null, filter);
  const { guard, feedback } = useSaveFeedback({ saved: 'Готово ✓' });

  // Действие над бронью: ошибка видна текстом (раньше промис без catch уходил
  // в unhandledRejection, и владелец не видел, что ничего не произошло).
  const act = (failPrefix: string, run: () => Promise<unknown>) =>
    guard(async () => { await run(); void reload(); }, failPrefix);

  return (
    <section style={card}>
      <h2 style={{ fontFamily: 'var(--serif)', fontSize: '1.625rem', fontWeight: 400, letterSpacing: '-0.01em', color: 'var(--text)', marginTop: 0, marginBottom: 14 }}>Записи</h2>
      <div style={{ display: 'flex', gap: 6, marginBottom: 16, flexWrap: 'wrap' }}>
        {FILTERS.map(f => (
          <button key={f.id} onClick={() => setFilter(f.id)}
            className={`ds-btn ds-btn--sm${filter === f.id ? '' : ' ds-btn--secondary'}`}>{f.label}</button>
        ))}
      </div>
      {feedback}
      {/* Сбой ≠ пусто: «Записей нет.» — только на реально пустом ответе. */}
      {failed && <PaperAlert title="Не удалось загрузить записи — возможно, неверный админ-ключ или нет соединения." sign="cup" onRetry={() => void retry()} />}
      {!failed && !bookings && <SkeletonLines widths={['60%', '90%', '75%']} />}
      {!failed && bookings?.length === 0 && <p className="u-faint14">Записей нет.</p>}
      {!failed && bookings?.map(b => (
        <div key={b.id} style={{ padding: '12px 0', borderBottom: '1px solid var(--line)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-10)', flexWrap: 'wrap' }}>
            <strong style={{ color: 'var(--text)', fontSize: '0.875rem' }}>{fmtTime(new Date(b.startsAt))} МСК</strong>
            <span style={{ fontSize: '0.75rem', padding: '2px 8px', borderRadius: 'var(--r-4)', background: statusBg(b.status), color: '#fff' }}>{statusLabel(b.status)}</span>
            <span className="u-flex1" />
            {b.status === 'HELD' && <button style={{ ...btn, padding: '5px 12px', fontSize: '0.8125rem' }} onClick={() => act('Не удалось подтвердить запись', () => api.adminConfirm(adminKey, b.id))}>Подтвердить</button>}
            {needsConfirmFinish(b) && <button style={{ ...btn, padding: '5px 12px', fontSize: '0.8125rem' }} onClick={() => act('Не удалось доделать запись', () => api.adminConfirm(adminKey, b.id))}>Доделать</button>}
            {b.status !== 'CANCELLED' && b.status !== 'COMPLETED' && <button style={{ ...btnGhost, padding: '5px 12px', fontSize: '0.8125rem', color: 'var(--accent-red)' }} onClick={() => act('Не удалось отменить запись', () => api.adminCancel(adminKey, b.id))}>Отменить</button>}
          </div>
          <div style={{ fontSize: '0.875rem', color: 'var(--text-sub)', marginTop: 6 }}>{bookingContactLine(b)}</div>
          {needsConfirmFinish(b) && <div style={{ fontSize: '0.8125rem', color: 'var(--accent-red)', marginTop: 6 }}>Подтверждена, но ссылка на встречу и календарь ещё не готовы. «Доделать» повторит только то, что не прошло; клиенту ничего не уйдёт.</div>}
          <BookingMeetingLink meetingUrl={b.meetingUrl} />
        </div>
      ))}
    </section>
  );
}

function statusLabel(s: string) { return { HELD: 'Ожидает', CONFIRMED: 'Подтверждена', CANCELLED: 'Отменена', COMPLETED: 'Завершена' }[s] ?? s; }
function statusBg(s: string) { return { HELD: 'var(--c-amber)', CONFIRMED: 'var(--accent)', CANCELLED: '#999', COMPLETED: 'var(--accent-green)' }[s] ?? '#999'; }
