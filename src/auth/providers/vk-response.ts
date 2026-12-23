import { UnauthorizedException } from '@nestjs/common';
import { oauthErrorCode } from '../oauth-error-code';
import { isValidEmail } from '../email.util';

// Разбор ответов VK ID. Наружу (лог) — только короткий код площадки: тело
// ответа и error_description несут чужой текст и могут нести токены.

type Json = Record<string, unknown>;
const asObject = (body: unknown): Json =>
  body !== null && typeof body === 'object' ? (body as Json) : {};

const denied = (code: unknown, status: number) =>
  new UnauthorizedException(
    `VK token error: ${oauthErrorCode(code)} (HTTP ${status})`,
  );

/** Тело ответа как JSON; не-JSON — пустой объект (текст разбора цитирует тело). */
export async function readVkJson(res: Response): Promise<unknown> {
  try {
    return await res.json();
  } catch {
    return {};
  }
}

// По типам VK ID SDK user_id — число; строку из цифр тоже принимаем.
const userId = (raw: unknown): string | undefined => {
  const id = typeof raw === 'number' ? String(raw) : raw;
  return typeof id === 'string' && /^[1-9]\d{0,19}$/.test(id) ? id : undefined;
};

/** Ответ POST /oauth2/auth; отказ VK приходит и с HTTP 200. */
export function parseVkToken(
  res: { ok: boolean; status: number },
  body: unknown,
) {
  const data = asObject(body);
  const accessToken = data.access_token;
  if (!res.ok || data.error || typeof accessToken !== 'string' || !accessToken)
    throw denied(data.error, res.status);
  const providerId = userId(data.user_id);
  if (!providerId) throw denied('bad_user_id', res.status);
  const email = typeof data.email === 'string' ? data.email.trim() : '';
  return {
    accessToken,
    providerId,
    email: isValidEmail(email) ? email : undefined,
  };
}

/** Ответ POST /oauth2/user_info → только имя, без фамилии (S16, 2026-11). */
export function parseVkFirstName(body: unknown): string | undefined {
  const name = asObject(asObject(body).user).first_name;
  return typeof name === 'string' ? name.trim() || undefined : undefined;
}
