import type { AnalyticsEventName } from '../analytics/analytics.constants';
import { sanitizeFieldsMeta } from './analytics-meta.sanitize-fields';
import { sanitizeScreenMeta } from './analytics-meta.sanitize-screens';
import { sanitizeCaseMeta } from './analytics-meta.sanitize-case';
import { sanitizeSelfMapMeta } from './analytics-meta.sanitize-self-map';
import * as cabinet from './analytics-meta.sanitize-cabinet';
import { sanitizeQuickActionMeta } from './analytics-meta.sanitize-quick-actions';
import { sanitizeLoginMeta } from './analytics-meta.sanitize-login';
import { sanitizeHomeMeta } from './analytics-meta.sanitize-home';
import { sanitizeDataExportMeta } from './analytics-meta.sanitize-data-export';
import { sanitizeCrawlerMeta } from '../analytics/crawler-visit.meta';
import { PUSH_EVENTS } from '../analytics/push-events.constants';
import { SERVER_META_EVENTS } from '../analytics/server-events.constants';

const PUSH_EVENT_SET: ReadonlySet<string> = new Set(PUSH_EVENTS);

// Санитизация meta для POST /api/event (правило №7/№10): пропускаем ТОЛЬКО
// известные поля конкретного события, чтобы в БД не утёк PII-объект с клиента.
export function sanitizeMeta(
  name: AnalyticsEventName,
  meta: Record<string, unknown> | undefined,
): Record<string, unknown> | undefined {
  if (!meta) return undefined;
  // Простые события (набор полей с проверкой) — таблица в sanitize-fields.
  const fields = sanitizeFieldsMeta(name, meta);
  if (fields) return fields.meta;
  if (cabinet.hasCabinetMeta(name))
    return cabinet.sanitizeCabinetMeta(name, meta);
  if (name === 'quick_action_toggle' || name === 'quick_action_move') {
    return sanitizeQuickActionMeta(name, meta);
  }
  if (name.startsWith('login_')) return sanitizeLoginMeta(name, meta);
  if (
    name === 'screen_customize_open' ||
    name === 'screen_block_toggle' ||
    name === 'screen_block_move'
  ) {
    return sanitizeScreenMeta(name, meta);
  }
  if (name === 'data_export') return sanitizeDataExportMeta(meta);
  if (name === 'crawler_visits') return sanitizeCrawlerMeta(meta);
  if (name === 'self_map_link') return sanitizeSelfMapMeta(meta);
  if (name.startsWith('case_')) {
    return sanitizeCaseMeta(name, meta);
  }
  // Запись из приложения (client-booking-events.constants.ts): opened — без
  // meta; created пишет сервер, статус с клиента не принимается — подделка
  // через POST /api/event в отчёт /stats не попадёт.
  if (name === 'client_booking_opened' || name === 'client_booking_created')
    return undefined;
  // meta этих событий пишет только сервер (SERVER_META_EVENTS): с клиента не
  // принимается ничего — подделка без meta в /stats не считается.
  if (SERVER_META_EVENTS.has(name)) return undefined;
  // Уведомления в приложении (push-events.constants.ts): push_subscribed/
  // unsubscribed/gone пишет только сервер — meta с клиента не принимается,
  // /stats считает только строки с meta; push_denied клиент шлёт без полей.
  if (PUSH_EVENT_SET.has(name)) return undefined;
  // Без meta: breath_start / stop_start / journey_open / ysq_help_open /
  // CONCEPT_EVENTS, CABINET_EVENTS; серверные notify_queue_tick, therapist_resigned, booking_slot_taken, booking_currency_chosen (подделке — без чисел).
  // Главная простого клиента (home_tile, tracker_skip, diary_quick_save) — свой файл.
  return sanitizeHomeMeta(name, meta);
}
