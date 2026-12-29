// Подписанный носитель вопроса «впервые здесь?»: личность из проверенного ответа площадки
// ждёт выбора человека в httpOnly-куке. Клиент её не присылает и подменить не может.
import * as jwt from 'jsonwebtoken';
import { FIRST_CHOICE_PROVIDERS } from '../../analytics/login-first-choice.constants';
import type { ProviderIdentity } from '../providers/types';

export const FIRST_LOGIN_COOKIE = 'first_login';
export const FIRST_LOGIN_TTL_S = 10 * 60; // столько же живёт кука (setOAuthCookie)

const ISSUER = 'schemehappens.ru';
const KIND = 'first_login';

export type FirstLoginProvider = (typeof FIRST_CHOICE_PROVIDERS)[number];

export const isFirstLoginProvider = (id: string): id is FirstLoginProvider =>
  (FIRST_CHOICE_PROVIDERS as readonly string[]).includes(id);

export interface PendingLogin {
  provider: FirstLoginProvider;
  identity: ProviderIdentity;
  /** Код билета, если вход начат в установленном приложении. */
  ticketCode: string | null;
}

export function signPendingLogin(
  secret: string,
  nonce: string,
  { provider, identity, ticketCode }: PendingLogin,
): string {
  const { providerId, displayName, email } = identity;
  return jwt.sign(
    {
      kind: KIND,
      provider,
      pid: providerId,
      name: displayName,
      email,
      tkt: ticketCode,
    },
    secret,
    {
      jwtid: nonce,
      expiresIn: FIRST_LOGIN_TTL_S,
      algorithm: 'HS256',
      issuer: ISSUER,
      audience: ISSUER,
    },
  );
}

/** null — куки нет, подпись чужая, срок вышел или токен выписан для другого. */
export function readPendingLogin(
  secret: string,
  cookie: string | undefined,
): (PendingLogin & { nonce: string }) | null {
  if (!cookie) return null;
  try {
    const p = jwt.verify(cookie, secret, {
      algorithms: ['HS256'],
      issuer: ISSUER,
      audience: ISSUER,
    }) as {
      kind?: string;
      jti?: string;
      provider: FirstLoginProvider;
      pid: string;
      name?: string;
      email?: string;
      tkt?: string | null;
    };
    if (p.kind !== KIND || !p.jti) return null;
    return {
      nonce: p.jti,
      provider: p.provider,
      identity: { providerId: p.pid, displayName: p.name, email: p.email },
      ticketCode: p.tkt ?? null,
    };
  } catch {
    return null;
  }
}
