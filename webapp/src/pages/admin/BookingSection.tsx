import { useCallback } from 'react';
import { api } from '../../api';
import type { AvailabilityRule, AdminBookingStatus } from '../../api';
import { useReportedData } from '../../hooks/useAsyncData';
import { PaperAlert } from '../../components/paper/PaperAlert';
import { card } from './shared';
import { StatusChip } from './StatusChip';
import { PricesManager } from './PricesManager';
import { SubPricesManager } from './SubPricesManager';
import { BookingsManager } from './BookingsManager';
import { ScheduleSection } from './ScheduleSection';
import { ClientBookingLink } from './ClientBookingLink';

/** Booking admin tab: integrations status, prices, schedule, bookings list. */
export function BookingSection({ adminKey }: { adminKey: string }) {
  const fetcher = useCallback(() => api.adminListRules(adminKey), [adminKey]);
  const { data: rules, reload, failed } = useReportedData<AvailabilityRule[]>('admin.rules', fetcher, []);
  return (
    <>
      <IntegrationStatus adminKey={adminKey} />
      <ClientBookingLink />
      <PricesManager adminKey={adminKey} />
      <SubPricesManager adminKey={adminKey} />
      <ScheduleSection rules={rules} rulesFailed={failed} onChange={reload} adminKey={adminKey} />
      <BookingsManager adminKey={adminKey} />
    </>
  );
}

// ── Integration status ──────────────────────────────────────────────────────
const StatusRow = ({ label, on, note, error }: { label: string; on: boolean; note?: string; error?: string }) => ( // error красной пометкой перекрывает note (2026-09-13)
  <div style={{ display: 'flex', alignItems: 'center', font: 'var(--type-caption)', gap: 12, padding: '8px 0' }}>
    <span className="u-fg u-flex1">{label}</span>
    <StatusChip tone={on && !error ? 'ok' : 'warn'}>{error ? `чтение не работает: ${error}` : on ? (note ?? 'вкл') : 'выкл'}</StatusChip>
  </div>
);

function IntegrationStatus({ adminKey }: { adminKey: string }) {
  const fetcher = useCallback(() => api.adminStatus(adminKey), [adminKey]);
  const { data: s, failed, retry } = useReportedData<AdminBookingStatus | null>('admin.bookingStatus', fetcher, null, adminKey);
  if (failed) return <section style={card}><PaperAlert title="Не удалось загрузить статус интеграций" sign="cup" onRetry={() => void retry()} /></section>;
  if (!s) return null;
  return (
    <section style={card}>
      <h2 className="adm-h">Интеграции</h2>
      <StatusRow label="Zoom (видео-ссылки)" on={!!s.zoom} note="вкл" />
      {!s.zoom && (
        <div style={{ font: 'var(--type-caption)', color: 'var(--text-muted)', margin: '0 0 8px' }}>
          Без Zoom выдаётся Jitsi-комната. Проверьте переменные:
          ACCOUNT_ID {s.zoomVars?.accountId ? '✓' : '✗'} · CLIENT_ID {s.zoomVars?.clientId ? '✓' : '✗'} · CLIENT_SECRET {s.zoomVars?.clientSecret ? '✓' : '✗'}
        </div>
      )}
      <StatusRow label="Robokassa (оплата)" on={!!s.robokassa} note={s.robokassaTest ? 'тест-режим' : 'боевой'} />
      <StatusRow label="Apple Calendar" on={!!s.appleCalendar} note={s.appleCalendar ? `вкл · занято: ${s.calendarBusyCount ?? '?'}` : undefined} error={s.calendarReadError ?? undefined} />
      {s.appleCalendar && (
        <div style={{ font: 'var(--type-caption)', color: 'var(--text-muted)', margin: '0 0 8px' }}>
          {Array.isArray(s.calendarNames) && s.calendarNames.length > 0
            ? <>Календари в скане: {s.calendarNames.join(', ')}</>
            : <>Календари не найдены — проверьте APPLE_ID / APPLE_APP_PASSWORD.</>}
        </div>
      )}
      {s.appleCalendar && !s.calendarBlocking && (s.calendarBusyCount ?? 0) > 0 && (
        <div style={{ font: 'var(--type-caption)', color: 'var(--text-muted)', margin: '0 0 8px' }}>
          Календарь видит {s.calendarBusyCount} занятых интервалов, но слоты пока НЕ блокируются.
          Включите переменную CALENDAR_BLOCK_SLOTS=true, чтобы нельзя было записаться поверх встреч.
        </div>
      )}
      {s.appleCalendar && s.calendarBlocking && (
        <div style={{ font: 'var(--type-caption)', color: 'var(--text-muted)', margin: '0 0 8px' }}>
          Блокировка слотов по календарю включена — занятое время скрывается из записи.
        </div>
      )}
      <StatusRow label="Резерв уведомлений на почту" on={!!s.emailFallback} />
      <div style={{ font: 'var(--type-caption)', color: 'var(--text-muted)', marginTop: 10 }}>
        Запись: {s.siteUrl} · Приложение: {s.appUrl}
      </div>
    </section>
  );
}
