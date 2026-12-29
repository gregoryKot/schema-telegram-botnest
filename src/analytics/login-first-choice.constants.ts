// Событие login_first_choice: вопрос «впервые здесь?» перед созданием аккаунта. Пишет только
// сервер (src/auth/first-login/), userId = null — приём login_oauth: подделку /stats не считает.
export const FIRST_CHOICE_PROVIDERS = ['vk', 'yandex', 'max'] as const;
export const FIRST_LOGIN_ANSWERS = [
  /** Вопрос показан: вход незнакомый, аккаунта ещё нет. */
  'asked',
  /** «Впервые» — аккаунт создан. */
  'new',
  /** «Уже есть записи в Telegram» — аккаунт не создан. */
  'telegram',
] as const;
export type FirstLoginAnswer = (typeof FIRST_LOGIN_ANSWERS)[number];

/** Ветка sanitizeMeta: только способ входа и ответ из закрытых списков. */
export function sanitizeFirstChoiceMeta(
  meta: Record<string, unknown>,
): Record<string, unknown> | undefined {
  const provider = FIRST_CHOICE_PROVIDERS.find((p) => p === meta.provider);
  const answer = FIRST_LOGIN_ANSWERS.find((a) => a === meta.answer);
  return provider && answer ? { provider, answer } : undefined;
}
