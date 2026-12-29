// Экран сверки входа /auth/confirm (webapp/src/pages/AuthConfirmPage.tsx):
// открыли и чем кончилось. Шлёт сайт литералами (loginConfirmTracking.ts), анонимно
// (/api/public-event). Тупик «код не найден» нашёл владелец руками: без
// событий брошенную сверку не видно. Блок /stats — login-confirm-metrics.ts.
// Отдельным файлом: analytics.constants.ts сверх лимита и обязан таять (№10).
export const LOGIN_CONFIRM_EVENTS = [
  'login_confirm_open',
  'login_confirm_result',
] as const;

/** meta.via у login_confirm_open: код набирают руками, билет выписал этот же браузер или код вводят в кабинете. */
export const LOGIN_CONFIRM_VIAS = ['manual', 'own', 'cabinet'] as const;

/** meta.outcome у login_confirm_result. */
export const LOGIN_CONFIRM_OUTCOMES = [
  'confirmed', // впустили
  'denied', // «это не я»
  'notfound', // «код не найден»: истёк, использован, сети или сессии нет
] as const;

const VIA_SET = new Set<string>(LOGIN_CONFIRM_VIAS);
const OUTCOME_SET = new Set<string>(LOGIN_CONFIRM_OUTCOMES);

/** Ветка sanitizeMeta: только перечислимые via/outcome — ни кода, ни устройства. */
export function sanitizeConfirmMeta(
  name: string,
  meta: Record<string, unknown>,
): Record<string, unknown> | undefined {
  const { via, outcome } = meta;
  if (name === 'login_confirm_open' && typeof via === 'string')
    return VIA_SET.has(via) ? { via } : undefined;
  if (name === 'login_confirm_result' && typeof outcome === 'string')
    return OUTCOME_SET.has(outcome) ? { outcome } : undefined;
  return undefined;
}
