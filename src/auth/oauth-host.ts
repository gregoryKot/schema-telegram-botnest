import { Logger, UnauthorizedException } from '@nestjs/common';
import type { Request, Response } from 'express';
import { cookieOptions, getCookie } from './auth-http.util';
import { isRedirectedHost } from '../infra/canonical-host';
import { requestHost } from '../infra/request-host';
import { hasLoopGuardMarker, withLoopGuardMarker } from './oauth-loop-guard';

// 2026-09-08: кука oauth_state должна жить на хосте КОЛБЭКА — редиректим на
// него ДО куки (ниже), причину mismatch классифицируем. 2026-09-16: если сам
// колбэк ведёт на редиректуемый хост (legacy/www) — цикл с main.ts, гард ниже.

export const OAUTH_STATE_COOKIE = 'oauth_state';
export const OAUTH_COOKIE_PATH = '/api/auth';

const logger = new Logger('OAuthHost');

/** Единые опции куки шага входа (oauth_state, first_login). `crossSite` — мини-приложение MAX в iframe. */
export function setOAuthCookie(
  res: Response,
  name: string,
  value: string,
  crossSite = false,
): void {
  // SameSite=None живёт только в cookieOptions (csrf.invariants.spec.ts).
  const base = cookieOptions(10 * 60, { crossSite });
  res.cookie(name, value, crossSite ? base : { ...base, sameSite: 'lax' });
}

/** Снять куку теми же атрибутами: в iframe MAX удаление без них браузер отбросит. */
export function clearOAuthCookie(
  res: Response,
  name: string,
  crossSite = false,
): void {
  const { maxAge: _maxAge, ...base } = cookieOptions(0, { crossSite });
  res.clearCookie(name, crossSite ? base : { ...base, sameSite: 'lax' });
}

// Живёт в infra/request-host.ts (общий с SEO-мидлваром статей); реэкспорт —
// чтобы потребители oauth-host не менялись.
export { requestHost };

/**
 * Не на хосте колбэка → 302 туда же, true; на хосте/без Host → false. Хост
 * колбэка сам подлежит редиректу (была бы петля) → false + error-лог.
 */
export function redirectToCallbackHost(
  req: Request,
  res: Response,
  callbackOrigin: string,
): boolean {
  const host = requestHost(req);
  if (!host) return false;
  const callbackHost = new URL(callbackOrigin).host.toLowerCase();
  if (host === callbackHost) return false;
  if (isRedirectedHost(callbackHost)) {
    logger.error(
      `адрес возврата OAuth ведёт на перенаправляемый хост ${callbackHost} — вход зациклился бы: *_REDIRECT_URI провайдера указывает не на канонический хост`,
    );
    return false;
  }
  if (hasLoopGuardMarker(req.originalUrl)) return false;
  res.redirect(302, withLoopGuardMarker(`${callbackOrigin}${req.originalUrl}`));
  return true;
}

/** Double-submit-проверка state; не совпало — throw с классифицированной причиной. */
export function assertOAuthStateMatches(
  req: Request,
  state: string,
  callbackOrigin: string,
): void {
  const saved = getCookie(req, OAUTH_STATE_COOKIE);
  if (saved === state) return;

  if (!saved) {
    const callbackHost = new URL(callbackOrigin).host.toLowerCase();
    if (requestHost(req) !== callbackHost) {
      throw new UnauthorizedException(
        'OAuth state mismatch: кука не пришла — колбэк на чужом хосте',
      );
    }
    throw new UnauthorizedException(
      'OAuth state mismatch: кука не пришла — истекла (10 минут) или вход начат в другом браузере',
    );
  }
  // Площадка вернула наш же state, но урезанным (VK вырезал точки JWT,
  // 2026-10-03): это поломка интеграции у всех, а не «второе окно» одного.
  if (saved.replace(/[^A-Za-z0-9_-]/g, '') === state) {
    throw new UnauthorizedException(
      'OAuth state mismatch: площадка вернула state без части символов — поломка интеграции, вход не работает ни у кого',
    );
  }
  throw new UnauthorizedException(
    'OAuth state mismatch: кука от другого запуска входа (второе окно входа)',
  );
}
