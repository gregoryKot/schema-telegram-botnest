// Security-трипваер: рассинхрон имён продуктовых событий между фронтом и
// бэком (правило №8 CLAUDE.md, этап 2.5 TEST_IMPROVEMENT_PLAN.md). Бэк
// валидирует событие по allow-list ANALYTICS_EVENTS
// (src/analytics/analytics.constants.ts) и молча дропает всё незнакомое
// (AnalyticsService.track) — опечатка в имени события на фронте не падает
// нигде, метрика просто тихо никогда не появляется в /stats. Инвариант:
// каждое имя события, которое фронт шлёт через trackEvent(…)/trackPublicEvent(…)
// литералом или константой, обязано быть в ANALYTICS_EVENTS.
import { readFileSync } from 'fs';
import { join } from 'path';
import { readFrontSources, sentEvents } from '../test-support/front-events';
import { ANALYTICS_EVENTS } from '../analytics/analytics.constants';
import { ENTRY_DELETE_TYPES } from '../analytics/entry-delete.constants';
import {
  SEARCH_RESULT_KINDS,
  TASK_ASSIGN_SOURCES,
} from '../analytics/cabinet-events.constants';

const ROOT = join(__dirname, '..', '..');

// 'game/src' — третий фронтенд (Phaser): шлёт анонимно через /api/public-event,
// его литералы тоже обязаны быть в ANALYTICS_EVENTS.
const findTrackedEvents = (): Set<string> =>
  new Set(sentEvents(readFrontSources(ROOT)).map((e) => e.name));

// (обратная сверка) События, отправку которых разбор фронта не видит, — каждое
// с реальной причиной. Список может только СОКРАЩАТЬСЯ.
const BACKEND_ONLY: Record<string, string> = {
  auth_rejected:
    'серверное событие: пишет только TelegramAuthGuard, когда мини-апп ' +
    'пришёл с пустой подписью (src/api/auth-failure.report.ts). Фронт его ' +
    'не шлёт и не должен — отчёт /stats считает только строки с userId = null',
  crisis_card_shown:
    'шлётся из общего хука shared/src/analytics/useCrisisCardTracking.ts ' +
    "вызовом track('crisis_card_shown', …), где track — параметр функции " +
    '(в реальности api.trackEvent), а не литеральный вызов trackEvent(',
  crisis_hotline_tapped:
    'та же причина, что и crisis_card_shown — useCrisisCardTracking.ts',
  today_streak_toggle:
    'легаси-имя: переключателей блоков «Сегодня» больше нет (см. ' +
    'комментарий в analytics.constants.ts), фронт не шлёт — оставлено в allow-list ' +
    'только ради уже накопленных исторических строк в БД',
  account_link_failed:
    'серверное событие: пишет trackLinkFailed (src/telegram/telegram.link-outcome.ts), ' +
    'когда код переноса протух или подтверждение упало; фронт его не шлёт',
  client_error:
    'серверное событие: пишет только ClientErrorsController при ' +
    'POST /api/client-errors (src/api/client-errors.controller.ts), не ' +
    'trackEvent() — фронт шлёт reportClientError(), а не аналитику напрямую. ' +
    'userId = null и троттлинг по source+section+ip — тот же приём, что у ' +
    'auth_rejected',
  signup_source:
    'серверное событие: пишет только бот в /start, когда payload — ' +
    'deep-link `src_<slug>` (parseSourceSlug, src/telegram/start-source.ts), ' +
    'ровно один раз при первом касании нового юзера. Фронт его не шлёт и не ' +
    'должен — атрибуция посева живёт только на сервере, иначе её можно ' +
    'подделать через POST /api/event',
  login_ticket_step:
    'серверное событие: пишет единственный шов LoginTicketReport ' +
    '(src/auth/login-ticket/login-ticket.report.ts), всегда с userId = null — ' +
    'тот же приём, что у auth_rejected. Фронт его не шлёт и не ' +
    'должен: шаги воронки входа известны только серверу (подтверждение ' +
    'происходит в боте или во внешнем браузере, а не в контейнере, который ' +
    'просил билет), и отчёт /stats считает строки с userId IS NULL',
  data_export:
    'серверное событие: пишет только эндпоинт выгрузки данных ' +
    '(GET /api/account/export, право на доступ по 152-ФЗ/GDPR), с реальным ' +
    'userId. Фронт его не шлёт: выгрузку запускает сам HTTP-запрос к ' +
    'эндпоинту, а не клиентское действие вроде клика — событие пишется в ' +
    'том же обработчике, что формирует файл',
  notify_queue_tick:
    'серверное событие: пишет только крон очереди уведомлений бота ' +
    '(src/telegram/telegram.schedule-queue.tally.ts), userId = null, meta — ' +
    'только числа прогона. Клиентского действия за ним нет вовсе: это итог ' +
    'отправки напоминаний, отчёт /stats считает строки с userId IS NULL',
  therapist_resigned:
    'серверное событие: пишет только TherapistExitService.resign после ' +
    'транзакции отказа от роли (DELETE /api/therapy/therapist-role), meta — ' +
    'число завершённых связей с клиентами. Фронт его не шлёт: отказ — сам ' +
    'HTTP-запрос, а /stats считает только строки с числом в meta, которое ' +
    'клиентский путь не пропускает (у события нет ветки в sanitizeMeta)',
  therapy_invite:
    'серверное событие: пишет только TherapyInviteService ' +
    '(src/therapy/therapy-invite.service.ts) при создании, подключении и ' +
    'отзыве приглашения; ветки в sanitizeMeta нет — meta с клиента ' +
    'отбрасывается, а /stats считает только строки с step и kind из ' +
    'therapy-invite-events.constants.ts',
  crawler_visits:
    'серверное событие: пишет только крон CrawlerHitsService ' +
    '(src/analytics/crawler-hits.service.ts) — счётчики заходов роботов ' +
    'нейросетей по User-Agent за час, userId = null. Фронт его не шлёт: ' +
    'заход робота видит только сервер; /stats считает только строки с ' +
    'userId IS NULL, а sanitizeMeta пропускает лишь закрытые списки',
  client_booking_created:
    'серверное событие: пишет только ClientBookingService ' +
    '(src/booking/client-booking.service.ts) после созданной брони, meta — ' +
    'статус held|confirmed; ветка sanitizeMeta отбрасывает meta с клиента, ' +
    'а /stats считает только строки со статусом из ' +
    'client-booking-events.constants.ts',
  booking_slot_taken:
    'серверное событие: пишет только createBookingGuarded ' +
    '(src/booking/booking.create.ts), когда запись ответила 409 «время уже ' +
    'заняли», userId = null, без meta. Фронт его не шлёт: отказ — ответ на ' +
    'HTTP-запрос записи; /stats считает только строки с userId = null',
  booking_currency_chosen:
    'серверное событие: пишет только BookingService.book после созданной ' +
    'брони, когда валюту назначил явный выбор посетителя при поясе без места ' +
    '(решение Р5), userId = null, meta — валюта. Выбор уходит полем currency ' +
    'в POST /api/booking/book, а не событием: форма записи анонимная, ' +
    'POST /api/event её не принял бы; /stats считает только строки с userId = null',
  ads_consent:
    'серверное событие: пишет только AdsConsentService при смене согласия на ' +
    'рекламу (бот, POST /api/settings, /ads_off); с клиента meta отбрасывается',
  reminder_snoozed:
    'серверное событие: пишет только бот после постановки отложенного ' +
    'напоминания в очередь (src/telegram/telegram.snooze.ts), meta — булев ' +
    'quietShift. Кнопка «Напомню через час» живёт под сообщением бота, у ' +
    'сайта такого действия нет; ветка sanitizeMeta отбрасывает meta с ' +
    'клиента, а /stats считает только строки с quietShift',
  login_one_tap:
    'серверное событие: пишет только GoogleOneTapService после проверки ' +
    'токена окна Google (src/auth/google-one-tap.service.ts), userId = null. ' +
    'Исход (вошёл / второй фактор / не принят) знает только сервер; слать его ' +
    'с фронта значило бы открыть отчёт о входе для накрутки через /api/event',
  login_oauth:
    'серверное событие: пишет общий хвост OAuth-колбэков после входа через ' +
    'VK ID или Яндекс ID (src/auth/oauth-login.report.ts), userId = null. ' +
    'Исход (вход / новый аккаунт / привязка) знает только сервер; с фронта ' +
    'событие открыло бы отчёт о входе для накрутки через /api/event',
  login_first_choice:
    'серверное событие: пишет FirstLoginService (src/auth/first-login/), ' +
    'userId = null — вопрос и ответ до создания аккаунта; с фронта событие ' +
    'открыло бы отчёт о входе для накрутки через /api/event',
  messenger_launch:
    'серверное событие: пишут ручки обмена подписи на сессию telegram/webapp ' +
    'и max/webapp (src/auth/auth-account.controller.ts, auth-max.controller.ts), ' +
    'userId = null. Фронт присылает только поле platform в теле обмена ' +
    '(shared/src/host/launchPlatform.ts), отдельного trackEvent у него нет',
  messenger_launch_failed:
    'серверное событие: пара к messenger_launch — пишут те же ручки обмена, ' +
    'когда подпись не сменилась на сессию (src/auth/exchange-failure.report.ts), ' +
    'userId = null. Причину отказа знает только сервер; клиент получил 401 и ' +
    'слать о нём отдельное событие ему незачем',
  asset_recovered:
    'шлёт webapp/public/asset-recovery.js (вне бандла, до входа) через ' +
    "fetch('/api/public-event') — грепом по trackEvent( не найти; литералы " +
    'скрипта сверяет src/analytics/asset-recovery.constants.spec.ts',
  weekly_repeat_queued:
    'серверное событие: пишет WeeklyRepeatScheduler при постановке в очередь ' +
    'уведомления «Повторы недели», meta.kind — mode|need; с клиента meta ' +
    'отбрасывается (sanitizeMeta без ветки), /stats считает строки с kind',
  guide_mark_added:
    'серверное событие: пишет GuideMarksService.trackAdded при создании ' +
    'отметки «Про клиента» (PUT /api/therapy/guide-marks/:clientId); meta с ' +
    'клиента отбрасывается (SERVER_META_EVENTS), /stats считает строки с kind',
  ysq_data_deleted:
    'серверное событие: пишет YsqController после транзакции DELETE ' +
    '/api/ysq-data (кнопка «Удалить результаты теста»). Сколько попыток ' +
    'стёрто, знает только сервер; кликать на фронте второй раз нечего',
  push_subscribed:
    'серверное событие: пишет только PushService.subscribe ' +
    '(src/push/push.service.ts) после сохранённой подписки и пробного ' +
    'уведомления, meta — delivered и service. Включение — сам HTTP-запрос ' +
    'POST /api/push/subscription; ветка sanitizeMeta отбрасывает meta с ' +
    'клиента, а /stats считает только строки с service',
  push_unsubscribed:
    'серверное событие: пишет только PushService.unsubscribe после ' +
    'POST /api/push/unsubscribe, meta — reason (user|logout); с клиента meta ' +
    'отбрасывается, /stats считает только строки с reason',
  push_gone:
    'серверное событие: пишет PushService, когда push-сервис ответил, что ' +
    'подписки больше нет, и сервер её удалил (очередь уведомлений или ' +
    'пробная отправка), meta — service. У фронта такого действия нет',
};

describe('трипваер: имена событий фронта ⊆ allow-list бэкенда (правило №8)', () => {
  const tracked = findTrackedEvents();

  it('санити: парсер живой — найдено ≥5 уникальных событий', () => {
    expect(tracked.size).toBeGreaterThanOrEqual(5);
  });

  it.each([...tracked])(
    'событие "%s", отправляемое фронтом, есть в ANALYTICS_EVENTS',
    (name) => {
      expect(ANALYTICS_EVENTS).toContain(name);
    },
  );

  it('каждое незасвеченное грепом событие бэка задокументировано в BACKEND_ONLY', () => {
    const undocumented = ANALYTICS_EVENTS.filter(
      (name) => !tracked.has(name) && !BACKEND_ONLY[name],
    );
    expect(undocumented).toEqual([]);
  });

  it('в BACKEND_ONLY нет событий, отправку которых разбор видит', () => {
    expect(Object.keys(BACKEND_ONLY).filter((n) => tracked.has(n))).toEqual([]);
  });

  it('BACKEND_ONLY не разросся сверх известного (может только сокращаться)', () => {
    // Новая запись — только у события, которое фронт не шлёт вовсе или шлёт мимо track(…).
    expect(Object.keys(BACKEND_ONLY).length).toBeLessThanOrEqual(30);
  });
});

// Тип удалённой записи (meta.type события entry_deleted): фронт держит union
// EntryDeleteType, бэк — allow-list ENTRY_DELETE_TYPES. Значение, которого нет
// на бэке, sanitizeMeta молча выбросит, и удаление пропадёт из /stats.
// До 2026-11 тип события был тем же, что «удаляемо в Моём пути»
// (JourneyDeletableType), и разбор фразы с дневником в него не помещались.
describe('трипваер: EntryDeleteType фронта = ENTRY_DELETE_TYPES бэка (правило №4)', () => {
  const FRONT = 'shared/src/share/analytics.ts';
  const src = readFileSync(join(ROOT, FRONT), 'utf8');
  const m = src.match(/export type EntryDeleteType\s*=([^;]+);/);
  const front = m
    ? [...m[1].matchAll(/['"]([a-z][a-z0-9_]*)['"]/g)].map((x) => x[1])
    : [];

  it('union EntryDeleteType найден и непуст', () => {
    expect(front.length).toBeGreaterThan(0);
  });

  it('списки совпадают в обе стороны', () => {
    expect([...front].sort()).toEqual([...ENTRY_DELETE_TYPES].sort());
  });
});

// Вид открытой строки общего поиска (meta.kind события search_result_open): значение,
// которого нет на бэке, sanitizeMeta выбросит, и вид пропадёт из /stats.
describe('трипваер: SEARCH_RESULT_KINDS фронта = бэка (правило №4)', () => {
  const FRONT = 'shared/src/share/searchAnalytics.ts';
  const src = readFileSync(join(ROOT, FRONT), 'utf8');
  const m = src.match(/export const SEARCH_RESULT_KINDS\s*=\s*\[([^\]]+)\]/);
  const front = m
    ? [...m[1].matchAll(/['"]([a-z][a-z0-9_]*)['"]/g)].map((x) => x[1])
    : [];

  it('список SEARCH_RESULT_KINDS найден и непуст', () => {
    expect(front.length).toBeGreaterThan(0);
  });

  it('списки совпадают в обе стороны', () => {
    expect([...front].sort()).toEqual([...SEARCH_RESULT_KINDS].sort());
  });
});

// Источник назначенного задания (meta.source события task_assign_source): та же пара списков.
describe('трипваер: TASK_ASSIGN_SOURCES фронта = бэка (правило №4)', () => {
  const src = readFileSync(
    join(ROOT, 'shared/src/share/taskAssignAnalytics.ts'),
    'utf8',
  );
  const m = src.match(/export const TASK_ASSIGN_SOURCES\s*=\s*\[([^\]]+)\]/);
  const front = m
    ? [...m[1].matchAll(/['"]([a-z][a-z0-9_]*)['"]/g)].map((x) => x[1])
    : [];

  it('списки непусты и совпадают в обе стороны', () => {
    expect(front.length).toBeGreaterThan(0);
    expect([...front].sort()).toEqual([...TASK_ASSIGN_SOURCES].sort());
  });
});
