import type { AnalyticsEventName } from '../analytics/analytics.constants';
import {
  SHEET_IDS,
  SHEET_PLACES,
} from '../analytics/sheet-events.constants';
import {
  SHARE_CARD_KIND_SET,
  CRISIS_SURFACE_SET,
  ONBOARDING_STEP_SET,
  HOME_SCREEN_ACTION_SET,
  HOME_SCREEN_SURFACE_SET,
  ACCOUNT_LINK_HOST_SET,
  ACCOUNT_LINK_FAIL_REASON_SET,
  SIGNUP_SOURCE_SET,
  PROFILE_PATTERN_KIND_SET,
  DIARY_JUMP_TARGET_SET,
  ENTRY_DELETE_TYPE_SET,
} from './dto/analytics.dto';

// Часть sanitizeMeta: событие → поля с проверкой. Все поля обязаны пройти,
// в ответ попадают только они.
type Check = (value: unknown) => boolean;

const oneOf =
  (set: ReadonlySet<string>): Check =>
  (v) =>
    typeof v === 'string' && set.has(v);
const bool: Check = (v) => typeof v === 'boolean';
const slug: Check = (v) => typeof v === 'string' && /^[a-z_]{1,64}$/.test(v);
const int =
  (min: number, max: number): Check =>
  (v) =>
    typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max;

const share = { kind: oneOf(SHARE_CARD_KIND_SET) };
const crisis = { surface: oneOf(CRISIS_SURFACE_SET) };
const chain = { from: slug, to: slug };
const mode = { modeId: slug };
const linkHost = oneOf(ACCOUNT_LINK_HOST_SET);

const FIELD_RULES: ReadonlyMap<
  AnalyticsEventName,
  Record<string, Check>
> = new Map<AnalyticsEventName, Record<string, Check>>([
  ['share_card', share],
  ['share_result', { ...share, ok: bool }],
  ['crisis_card_shown', crisis],
  ['crisis_hotline_tapped', crisis],
  ['today_streak_toggle', { hidden: bool }],
  // «Показать клиенту» схему случая: только включил/выключил, без id клиента.
  ['concept_shared', { on: bool }],
  ['onboarding_step', { step: oneOf(ONBOARDING_STEP_SET) }],
  [
    'home_screen_offer',
    {
      action: oneOf(HOME_SCREEN_ACTION_SET),
      surface: oneOf(HOME_SCREEN_SURFACE_SET),
    },
  ],
  [
    'sheet_download',
    {
      sheet: oneOf(new Set(SHEET_IDS)),
      filled: bool,
      place: oneOf(new Set(SHEET_PLACES)),
    },
  ],
  ['mode_card_saved', { modeId: slug, filledFields: int(0, 7) }],
  ['mode_entry_saved', { filledFields: int(0, 7), filledHealthy: bool }],
  ['mode_chain_followup', chain],
  ['mode_doubt_switched', chain],
  ['mode_doubt_opened', mode],
  ['mode_test_completed', mode],
  ['account_link_started', { host: linkHost }],
  ['account_link_confirmed', { host: linkHost, merged: bool }],
  [
    'account_link_failed',
    { host: linkHost, reason: oneOf(ACCOUNT_LINK_FAIL_REASON_SET) },
  ],
  // Пишет только бот в /start (parseSourceSlug); whitelist — на случай ручного
  // вызова POST /api/event: свободный slug сюда не попадёт.
  ['signup_source', { src: oneOf(SIGNUP_SOURCE_SET) }],
  ['profile_pattern_open', { kind: oneOf(PROFILE_PATTERN_KIND_SET) }],
  ['diary_jump', { to: oneOf(DIARY_JUMP_TARGET_SET) }],
  ['entry_deleted', { type: oneOf(ENTRY_DELETE_TYPE_SET) }],
]);

/** null — событие не из этой таблицы; meta: undefined — поля не прошли. */
export function sanitizeFieldsMeta(
  name: AnalyticsEventName,
  meta: Record<string, unknown>,
): { meta: Record<string, unknown> | undefined } | null {
  // Только положительное целое, с потолком — защита от мусора/переполнения.
  if (name === 'outbox_flush') {
    const { count } = meta;
    return {
      meta: int(1, Infinity)(count)
        ? { count: Math.min(count as number, 1000) }
        : undefined,
    };
  }
  // Событие валидно и без meta — count не обязателен для факта открытия.
  if (name === 'warm_words_open') {
    const { count } = meta;
    return { meta: int(0, 1000)(count) ? { count } : {} };
  }
  const rules = FIELD_RULES.get(name);
  if (!rules) return null;
  const out: Record<string, unknown> = {};
  for (const [field, check] of Object.entries(rules)) {
    if (!check(meta[field])) return { meta: undefined };
    out[field] = meta[field];
  }
  return { meta: out };
}
