import { ForbiddenException } from '@nestjs/common';
import type { Request } from 'express';
import type { CallerIdentityService } from './caller-identity';
import { refreshCookieOf } from './step-up';

// Б2 аудита 11-29: одного access-токена мало (его могли украсть) — нужна живая
// refresh-кука этого браузера того же аккаунта.
export async function requireLiveSession(
  identity: Pick<CallerIdentityService, 'sessionUserIdForRefresh'>,
  req: Request,
  userId: bigint,
): Promise<void> {
  const raw = refreshCookieOf(req);
  const owner = raw ? await identity.sessionUserIdForRefresh(raw) : null;
  if (owner === userId) return;
  throw new ForbiddenException({
    message:
      'Двухфакторную защиту можно включить только в браузере, где выполнен вход. Нужен новый вход на сайте.',
    reason: 'fresh_session_required',
  });
}
