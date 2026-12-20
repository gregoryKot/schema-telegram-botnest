// Страницы и файлы сайта, которые сервер отдаёт до ServeStatic, с ценой из админки (корень — его же).
import { MiddlewareConsumer, RequestMethod } from '@nestjs/common';
import { existsSync, readFileSync } from 'fs';
import { join } from 'path';
import type { LandingText } from './booking/landing-price';
import { homeSeoMiddleware } from './articles/home-seo.middleware';
import { withLlmsArticles } from './articles/llms-articles';
import { quizSeoMiddleware } from './quiz/quiz-seo.middleware';
import { configureSitePageSeo } from './infra/site-page-seo';
import { PRICE_FILE_ROUTES, priceFilesMiddleware } from './infra/price-files';
import { PRACTICE_ALIAS_HOSTS } from './practice-domain.middleware';
import {
  PRACTICE_PREVIEW_ROUTES,
  practiceIndexMiddleware,
} from './practice-index-html';

/** После practiceDomainMiddleware и configureBuildAssets, до ServeStatic. */
export function configureSitePages(
  consumer: MiddlewareConsumer,
  root: string | undefined,
  landingText: LandingText,
): void {
  const read = (file: string): string | null => {
    const path = root ? join(root, file) : null;
    return path && existsSync(path) ? readFileSync(path, 'utf8') : null;
  };
  const html = read('index.html');

  // Страницы визитки на алиасе (и /index.html как «/») — своя карточка ссылки и canonical.
  consumer
    .apply(practiceIndexMiddleware(html, PRACTICE_ALIAS_HOSTS, landingText))
    .forRoutes(...PRACTICE_PREVIEW_ROUTES, {
      path: '/index.html',
      method: RequestMethod.GET,
    });
  // Главная продукта (текст в #root для робота без JS); визитка сюда не доходит.
  consumer
    .apply(homeSeoMiddleware(html, landingText))
    .forRoutes({ path: '/', method: RequestMethod.GET });
  consumer
    .apply(quizSeoMiddleware(html, landingText))
    .forRoutes(
      { path: 'tests', method: RequestMethod.GET },
      { path: 'tests/*path', method: RequestMethod.GET },
    );
  configureSitePageSeo(consumer, html, landingText); // /install, /privacy, /offer
  const llms = withLlmsArticles(read('llms.txt')); // разделы статей — из сида
  const files = { '/llms.txt': llms, '/index.html': html };
  consumer
    .apply(priceFilesMiddleware(files, landingText))
    .forRoutes(...PRICE_FILE_ROUTES);
}
