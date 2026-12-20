import { MiddlewareConsumer, RequestMethod } from '@nestjs/common';
import { SITE_URL, type SeoPage } from '../articles/article-seo.render';
import type { LandingText } from '../booking/landing-price';
import { seoPageMiddleware } from './seo-page.middleware';

// Страницы сайта без своего рендера: свои canonical и meta, иначе Яндекс
// видит в них дубль главной («Неканоническая», «Канонический адрес не указан»).
function page(path: string, h1: string, title: string, lead: string): SeoPage {
  return {
    title,
    ogTitle: h1,
    description: lead,
    canonicalUrl: `${SITE_URL}${path}`,
    ogType: 'website',
    bodyHtml: `<section><h1>${h1}</h1><p>${lead}</p></section>`,
  };
}

const INSTALL_LEAD =
  'Ставится прямо из браузера, без магазина приложений: значок на экране, запуск на весь экран, свои записи и трекер всегда под рукой.';

const PAGES: Record<string, SeoPage> = {
  '/install': {
    ...page(
      '/install',
      'Установить приложение «Всё по схеме»',
      'Установить приложение на телефон – Всё по схеме',
      INSTALL_LEAD,
    ),
    description: `Приложение по схема-терапии на телефон и компьютер. ${INSTALL_LEAD}`,
  },
  '/privacy': page(
    '/privacy',
    'Политика конфиденциальности',
    'Политика конфиденциальности – Всё по схеме',
    'Как сайты kotlarewski.gr и schemehappens.ru и приложение «Всё по схеме» обрабатывают персональные данные по закону № 152-ФЗ: что собирается, зачем и как это удалить.',
  ),
  '/offer': page(
    '/offer',
    'Публичная оферта',
    'Публичная оферта – Всё по схеме',
    'Условия консультаций в подходе схема-терапия: как записаться, стоимость и оплата, отмена, перенос и возврат.',
  ),
};

/** Путь без хвостового слэша → своя страница; иначе null. */
export function sitePageSeo(path: string): SeoPage | null {
  return PAGES[path] ?? null;
}

export function configureSitePageSeo(
  consumer: MiddlewareConsumer,
  html: string | null,
  landingText: LandingText,
): void {
  consumer.apply(seoPageMiddleware(html, landingText, sitePageSeo)).forRoutes(
    ...Object.keys(PAGES).map((p) => ({
      path: p.slice(1),
      method: RequestMethod.GET,
    })),
  );
}
