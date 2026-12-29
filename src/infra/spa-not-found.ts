// Мягкий 404 (Яндекс Вебмастер): SPA-фолбэк отдавал index.html со статусом 200
// любому пути. Путь вне маршрутов продукта и без файла в сборке получает 404 с
// тем же index.html — SPA покажет свою заглушку, а поисковик не возьмёт адрес в индекс.
import { MiddlewareConsumer, RequestMethod } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';
import { existsSync } from 'fs';
import { resolve, sep } from 'path';
import { PRACTICE_ALIAS_HOSTS } from '../practice-domain.middleware';
import { requestHost } from './request-host';

/** Маршруты appRoutes из webapp/src/App.tsx; сверка — spa-not-found.spec.ts. */
export const APP_ROUTE_PATTERNS = [
  '/',
  '/articles',
  '/articles/:slug',
  '/tests',
  '/tests/:quizId',
  '/subscribe',
  '/donate',
  '/privacy',
  '/consent',
  '/booking/consent',
  '/offer',
  '/admin',
  '/booking-admin',
  '/articles-admin',
  '/login',
  '/auth/callback',
  '/auth/confirm',
  '/code',
  '/auth/2fa',
  '/auth/first',
  '/auth/error',
  '/link',
  '/install',
  '/sheet/:id',
  '/account',
  '/account/merge',
  '/today',
  '/diary',
  '/more',
  '/schemas',
  '/profile',
  '/practice',
  '/help',
  '/exercises',
  '/cabinet',
  '/cabinet/:clientId',
  '/cabinet/:clientId/:tab',
] as const;

/** Ручки сервера вне SPA (свой ответ и статус); новый не-/api контроллер — сюда. */
const SERVER_PREFIXES = ['/api', '/health'];

// React Router сравнивает пути без учёта регистра и хвостового слэша.
const APP_ROUTE_RE = new RegExp(
  `^(?:${APP_ROUTE_PATTERNS.map((p) => p.replace(/:[a-z]+/gi, '[^/]+')).join('|')})/*$`,
  'i',
);

export function isAppRoute(path: string): boolean {
  return APP_ROUTE_RE.test(path);
}

function inBuild(root: string, path: string): boolean {
  let rel: string;
  try {
    rel = decodeURIComponent(path);
  } catch {
    return false;
  }
  const base = resolve(root);
  const file = resolve(base, `.${rel}`);
  return (file === base || file.startsWith(base + sep)) && existsSync(file);
}

/** Регистрировать последним, перед ServeStatic: ставит только статус, ответ
 *  (index.html) отдаёт фолбэк ServeStatic; middleware после него унаследовали бы 404. */
export function spaNotFoundMiddleware(
  root: string | undefined,
  aliasHosts: ReadonlySet<string> = PRACTICE_ALIAS_HOSTS,
) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const path = req.path;
    if (
      root &&
      (req.method === 'GET' || req.method === 'HEAD') &&
      !aliasHosts.has(requestHost(req)) &&
      !SERVER_PREFIXES.some((p) => path === p || path.startsWith(`${p}/`)) &&
      !isAppRoute(path) &&
      !inBuild(root, path)
    ) {
      res.status(404);
    }
    next();
  };
}

export function configureSpaNotFound(
  consumer: MiddlewareConsumer,
  root: string | undefined,
): void {
  consumer
    .apply(spaNotFoundMiddleware(root))
    .forRoutes({ path: '{*path}', method: RequestMethod.ALL });
}
