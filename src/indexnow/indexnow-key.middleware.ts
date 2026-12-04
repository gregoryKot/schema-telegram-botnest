import type { Request, Response } from 'express';
import { indexNowKey } from './indexnow.config';

/** Файл ключа /<ключ>.txt на любом хосте сайта: по нему поисковик сверяет,
 *  что пинг прислал владелец. Стоит до ServeStatic — иначе SPA отдала бы index.html. */
export function indexNowKeyMiddleware(
  req: Request,
  res: Response,
  next: () => void,
): void {
  const key = indexNowKey();
  if (!key || req.path !== `/${key}.txt`) {
    next();
    return;
  }
  res.setHeader('Cache-Control', 'public, max-age=86400');
  res.type('text/plain').send(key);
}
