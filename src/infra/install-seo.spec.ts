// /install — своя посадочная: canonical на себя, а не на главную (Яндекс
// исключал её как «Канонический адрес не указан»). Каталог install/ сборки
// (видео) — рядом: express.static отдавал /install редиректом на /install/.
import express from 'express';
import request from 'supertest';
import { SITE_URL } from '../articles/article-seo.render';
import { installSeoPage } from './install-seo';
import { seoPageMiddleware } from './seo-page.middleware';

const BASE =
  `<!doctype html><html><head><title>t</title>` +
  `<meta name="description" content="d" />` +
  `<link rel="canonical" href="${SITE_URL}/" />` +
  `</head><body><div id="root"></div></body></html>`;

function buildApp() {
  const app = express();
  const mw = seoPageMiddleware(BASE, (t) => Promise.resolve(t), installSeoPage);
  app.get('/{*path}', mw, (_req, res) => {
    res.send('SPA');
  });
  return app;
}

describe('/install: свой canonical и meta', () => {
  it.each(['/install', '/install/'])(
    '%s → 200, canonical /install',
    async (path) => {
      const res = await request(buildApp())
        .get(path)
        .set('Host', 'schemehappens.ru');
      expect(res.status).toBe(200);
      expect(res.text).toContain(
        `<link rel="canonical" href="${SITE_URL}/install" />`,
      );
      expect(res.text).toContain(
        '<title>Установить приложение на телефон – Всё по схеме</title>',
      );
      expect(res.text).not.toContain('content="d"');
    },
  );

  it('видео каталога и визитка — мимо', async () => {
    const app = buildApp();
    const get = (path: string, host = 'schemehappens.ru') =>
      request(app).get(path).set('Host', host);
    expect((await get('/install/install-ios-safari.mp4')).text).toBe('SPA');
    expect((await get('/install', 'kotlarewski.gr')).text).toBe('SPA');
  });
});
