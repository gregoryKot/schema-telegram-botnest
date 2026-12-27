// Первый кадр до бандла (инцидент 2026-12: белая вспышка на визитке, голый текст краулера).
// Бандл (/assets/*.js) заблокирован — работает только theme.js: фон <html> равен фону
// своего домена, а в #root нет видимого текста, кроме экрана загрузки #boot.
// kotlarewski.localhost — Chromium ведёт `*.localhost` на петлю, хост попадает под /kotlarewski\./.
import { test, expect } from './support/test';
import { seoRoot, SPA_ROOT } from '../src/infra/spa-root';

test.use({ session: 'anonymous' });

const PORT = 4173;
const FRAMES = [
  {
    name: 'продукт',
    host: '127.0.0.1',
    light: 'rgb(255, 255, 255)',
    // Продукт не следует теме системы: без выбора в localStorage — белый лист (стиль «3 · Яркий»).
    dark: 'rgb(255, 255, 255)',
  },
  {
    name: 'визитка',
    host: 'kotlarewski.localhost',
    light: 'rgb(255, 255, 255)',
    dark: 'rgb(17, 17, 17)',
  },
];

test.describe('первый кадр без бандла', () => {
  for (const f of FRAMES) {
    for (const scheme of ['light', 'dark'] as const) {
      test(`${f.name}, система ${scheme}: фон листа и скрытый текст краулера`, async ({
        page,
      }) => {
        await page.emulateMedia({ colorScheme: scheme });
        await page.route('**/assets/*.js', (r) => r.abort());
        // Как сервер: текст для краулера внутри #root рядом с #boot.
        await page.route(`http://${f.host}:${PORT}/`, async (route) => {
          // route.fetch идёт из Node, а не из Chromium: резолв *.localhost на раннере ненадёжен —
          // шлём на петлю, хост визитки — заголовком.
          const res = await route.fetch({
            url: `http://127.0.0.1:${PORT}/`,
            headers: {
              ...route.request().headers(),
              host: `${f.host}:${PORT}`,
            },
          });
          const html = (await res.text()).replace(
            SPA_ROOT,
            seoRoot('<h1>Текст для робота</h1>'),
          );
          await route.fulfill({ response: res, body: html });
        });
        await page.goto(`http://${f.host}:${PORT}/`, {
          waitUntil: 'domcontentloaded',
        });
        const bg = await page.evaluate(
          () => getComputedStyle(document.documentElement).backgroundColor,
        );
        expect(bg).toBe(f[scheme]);
        await expect(page.locator('.seo-text')).toBeHidden();
        await expect(page.getByText('Текст для робота')).toBeHidden();
      });
    }
  }
});
