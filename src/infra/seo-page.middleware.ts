import type { Request, Response } from 'express';
import { injectSeo, type SeoPage } from '../articles/article-seo.render';
import type { LandingText } from '../booking/landing-price';
import { PRACTICE_ALIAS_HOSTS } from '../practice-domain.middleware';
import { requestHost } from './request-host';
import { REVALIDATE } from './static-cache';

export interface SeoPageOptions {
  aliasHosts?: ReadonlySet<string>;
  /** Путь раздела без своей страницы (неизвестный id) — дальше со статусом 404. */
  notFound?: (path: string) => boolean;
}

/** GET страницы на хосте приложения → index.html со своими title, description,
 *  canonical и текстом (pageFor — по пути без хвостового слэша); нет страницы,
 *  алиас-хост или нет сборки — дальше (ServeStatic). */
export function seoPageMiddleware(
  html: string | null,
  landingText: LandingText,
  pageFor: (path: string) => SeoPage | null,
  { aliasHosts = PRACTICE_ALIAS_HOSTS, notFound }: SeoPageOptions = {},
) {
  return async (req: Request, res: Response, next: () => void) => {
    const path = req.path.replace(/\/+$/, '');
    const page = pageFor(path);
    if (!html || !page || aliasHosts.has(requestHost(req))) {
      if (!page && notFound?.(path) && !aliasHosts.has(requestHost(req))) {
        res.status(404); // фолбэк ServeStatic отдаст index.html с этим статусом
      }
      next();
      return;
    }
    const body = await landingText(injectSeo(html, page));
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', REVALIDATE);
    res.send(body);
  };
}
