// Админка в браузерном смоке (/admin, вход по ключу ADMIN_BOOKING_KEY в заголовке x-admin-key):
// ответы ручек вкладок поверх FIXTURES через `api.overrides` (e2e-browser/focus-gap.spec.ts).
// Форма — типы, которыми эти ответы читает сайт. Сверки с сервером, как у FIXTURES, нет: ответы
// зависят от env (status) и от сида базы (фразы канала, статьи) — значение не воспроизвести.
import type {
  AdminBooking,
  AdminBookingStatus,
  Article,
  AvailabilityRule,
  ChannelScheduleView,
  HealthyAdultPhrase,
  HealthyAdultPoolStatus,
  SessionOption,
} from '../../webapp/src/api.types';
import type { AdminCalendar } from '../../webapp/src/api.calendar.types';
import type { AdminOverview } from '../../shared/src/analytics/adminAnalytics';
import type { StubApiHandle } from './stubApi';

const STATUS: AdminBookingStatus = {
  siteUrl: '(default kotlarewski.gr)',
  appUrl: '(default schemehappens.ru)',
  robokassa: false,
  robokassaTest: false,
  zoom: false,
  zoomVars: { accountId: false, clientId: false, clientSecret: false },
  meetingStaticUrl: false,
  appleCalendar: false,
  calendarBusyCount: null,
  calendarNames: [],
  calendarReadError: null,
  calendarBlocking: false,
  emailFallback: false,
};

const rule: AvailabilityRule = {
  id: 1,
  dayOfWeek: 2,
  startHour: 10,
  startMinute: 0,
  endHour: 18,
  endMinute: 0,
  sessionDuration: 50,
  bufferMin: 10,
  timezone: 'Europe/Moscow',
  isActive: true,
};
const prices: SessionOption[] = [
  {
    type: 'INTRO_15',
    label: 'Знакомство',
    durationMin: 15,
    price: 0,
    note: '',
  },
  {
    type: 'SESSION_50',
    label: 'Сессия',
    durationMin: 50,
    price: 5000,
    note: '',
  },
];
const booking: AdminBooking = {
  id: 1,
  startsAt: '2099-01-12T07:00:00.000Z',
  durationMin: 50,
  type: 'SESSION_50',
  status: 'CONFIRMED',
  clientName: 'Анна',
  clientContact: '@anna',
  clientChannel: 'telegram',
  message: null,
  cancelToken: 'stub',
  meetingUrl: null,
  confirmEffectsDoneAt: null,
};
const calendar: AdminCalendar = {
  timezone: 'Europe/Moscow',
  calendarConnected: false,
  calendarBlocking: false,
  calendarReadError: null,
  days: [],
};
const overview: AdminOverview = {
  days: 30,
  totals: {
    users: 12,
    therapists: 2,
    clientsInTherapy: 3,
    activeToday: 4,
    active7: 7,
    active30: 10,
    newInPeriod: 5,
  },
  daily: [{ date: '2026-11-01', active: 4, newUsers: 1, events: 20 }],
  features: [
    { id: 'tracker', title: 'Трекер потребностей', events: 20, users: 4 },
  ],
};
const article: Article = {
  id: 1,
  slug: 'kritik',
  title: 'Внутренний Критик',
  description: 'Откуда он берётся',
  date: '2026-11-01',
  readMin: 5,
  diagramKey: null,
  content: 'Текст статьи.',
};
const phrase: HealthyAdultPhrase = {
  id: 1,
  text: 'Можно не спешить.',
  enabled: true,
  sortOrder: 0,
};
const pool: HealthyAdultPoolStatus = { enabled: 1, unused: 1, daysLeft: 1 };
const schedule: ChannelScheduleView = {
  paused: false,
  exact: false,
  days: [1, 3, 5],
  times: ['09:00'],
  nextPostAt: null,
};

export const ADMIN_FIXTURES: Record<string, unknown> = {
  'GET /api/booking/admin/status': STATUS,
  'GET /api/booking/admin/rules': [rule],
  'GET /api/booking/admin/prices': prices,
  'GET /api/booking/admin/sub-prices': [
    { period: 'month', price: 500 },
    { period: 'year', price: 5000 },
  ],
  'GET /api/booking/admin/list': [booking],
  'GET /api/booking/admin/calendar': calendar,
  'GET /api/analytics/admin/overview': overview,
  'GET /api/articles/admin/list': [article],
  'GET /api/healthy-adult/admin/list': [phrase],
  'GET /api/healthy-adult/admin/pool-status': pool,
  'GET /api/healthy-adult/admin/schedule': schedule,
};

export function asAdmin(api: StubApiHandle): void {
  for (const [key, body] of Object.entries(ADMIN_FIXTURES))
    api.overrides.set(key, body);
}
