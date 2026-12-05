import { MiddlewareConsumer, RequestMethod } from '@nestjs/common';
import { SITE_URL, type SeoPage } from '../articles/article-seo.render';
import type { LandingText } from '../booking/landing-price';
import { seoPageMiddleware } from './seo-page.middleware';

// /install — посадочная установки приложения (рекламная): свои canonical и
// meta, иначе Яндекс видит дубль главной («Канонический адрес не указан»).
const TITLE = 'Установить приложение «Всё по схеме»';
const LEAD =
  'Ставится прямо из браузера, без магазина приложений: значок на экране, запуск на весь экран, свои записи и трекер всегда под рукой.';

const INSTALL_PAGE: SeoPage = {
  title: 'Установить приложение на телефон – Всё по схеме',
  ogTitle: TITLE,
  description: `Приложение по схема-терапии на телефон и компьютер. ${LEAD}`,
  canonicalUrl: `${SITE_URL}/install`,
  ogType: 'website',
  bodyHtml: `<section><h1>${TITLE}</h1><p>${LEAD}</p></section>`,
};

/** Путь без хвостового слэша → страница установки; иначе null. */
export function installSeoPage(path: string): SeoPage | null {
  return path === '/install' ? INSTALL_PAGE : null;
}

export function configureInstallSeo(
  consumer: MiddlewareConsumer,
  html: string | null,
  landingText: LandingText,
): void {
  consumer
    .apply(seoPageMiddleware(html, landingText, installSeoPage))
    .forRoutes({ path: 'install', method: RequestMethod.GET });
}
