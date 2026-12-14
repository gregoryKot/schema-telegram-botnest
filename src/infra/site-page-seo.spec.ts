// /install, /privacy, /offer — canonical на себя, а не на главную: Яндекс
// исключал их как «Канонический адрес не указан» и «Неканоническая». Каталог
// install/ сборки (видео) — рядом: express.static отдавал /install редиректом.
import express from 'express';
import request from 'supertest';
import { SITE_URL } from '../articles/article-seo.render';
import { sitePageSeo } from './site-page-seo';
import { seoPageMiddleware } from './seo-page.middleware';

const BASE =
  `<!doctype html><html><head><title>t</title>` +
  `<meta name="description" content="d" />` +
  `<link rel="canonical" href="${SITE_URL}/" />` +
  `</head><body><div id="root"></div></body></html>`;

function buildApp() {
  const app = express();
  const mw = seoPageMiddleware(BASE, (t) => Promise.resolve(t), sitePageSeo);
  app.get('/{*path}', mw, (_req, res) => {
    res.send('SPA');
  });
  return app;
}

describe('страницы без своего рендера: свой canonical и meta', () => {
  it.each([
    ['/install', '/install', 'Установить приложение на телефон – Всё по схеме'],
    [
      '/install/',
      '/install',
      'Установить приложение на телефон – Всё по схеме',
    ],
    ['/privacy', '/privacy', 'Политика конфиденциальности – Всё по схеме'],
    ['/offer/', '/offer', 'Публичная оферта – Всё по схеме'],
  ])('%s → 200, canonical %s', async (path, canonical, title) => {
    const res = await request(buildApp())
      .get(path)
      .set('Host', 'schemehappens.ru');
    expect(res.status).toBe(200);
    expect(res.text).toContain(
      `<link rel="canonical" href="${SITE_URL}${canonical}" />`,
    );
    expect(res.text).toContain(`<title>${title}</title>`);
    expect(res.text).not.toContain('content="d"');
  });

  it('видео каталога и визитка — мимо', async () => {
    const app = buildApp();
    const get = (path: string, host = 'schemehappens.ru') =>
      request(app).get(path).set('Host', host);
    expect((await get('/install/install-ios-safari.mp4')).text).toBe('SPA');
    expect((await get('/install', 'kotlarewski.gr')).text).toBe('SPA');
  });
});
