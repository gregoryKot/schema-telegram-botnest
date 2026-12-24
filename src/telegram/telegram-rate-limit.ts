// Разбор 429 Telegram: `parameters.retry_after` — ждать столько секунд, более ранний повтор продлевает лимит.
// Отдельный файл: гейт записанных фикстур заводит парсер по пути (правило №23).

interface RateLimitedResponse {
  error_code?: unknown;
  parameters?: { retry_after?: unknown };
}

function responseOf(err: unknown): RateLimitedResponse | null {
  if (!err || typeof err !== 'object') return null;
  const res = (err as { response?: unknown }).response;
  return res && typeof res === 'object' ? res : null;
}

/** Telegram ответил 429: запросы с этого бота сейчас идут слишком часто. */
export function isRateLimited(err: unknown): boolean {
  return responseOf(err)?.error_code === 429;
}

/**
 * Сколько ждать перед повтором, в миллисекундах. `null` — ответ не 429 либо
 * Telegram срок не назвал: тогда ждать «наугад» нельзя, вызывающий
 * останавливается и пробует в следующий заход.
 */
export function retryAfterMs(err: unknown): number | null {
  const res = responseOf(err);
  if (res?.error_code !== 429) return null;
  const seconds = res.parameters?.retry_after;
  if (typeof seconds !== 'number' || !Number.isFinite(seconds)) return null;
  if (seconds <= 0) return null;
  return Math.ceil(seconds * 1000);
}
