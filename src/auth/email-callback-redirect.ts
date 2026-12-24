// GET из письма токен не гасит (сканеры и превью открывают ссылки раньше человека): уводит на /auth/callback с
// `email_token`, а страница сама шлёт POST /api/auth/email/consume (same-site, кука едет сама).

/** Путь страницы-погашения и имя параметра с токеном (общие с webapp). */
export const EMAIL_CONSUME_PATH = '/auth/callback';
export const EMAIL_CONSUME_PARAM = 'email_token';

/** Куда вести браузер со ссылки из письма. Токен НЕ погашается. */
export function emailCallbackRedirectUrl(
  frontendBase: string,
  rawToken: unknown,
): string {
  const base = frontendBase.replace(/\/$/, '');
  // Нет токена (или их два: ?token=a&token=b) — экран ошибки, а не пустая страница.
  if (typeof rawToken !== 'string' || !rawToken) {
    return `${base}/auth/error?reason=email_link_expired`;
  }
  const q = new URLSearchParams({ [EMAIL_CONSUME_PARAM]: rawToken });
  return `${base}${EMAIL_CONSUME_PATH}?${q.toString()}`;
}
