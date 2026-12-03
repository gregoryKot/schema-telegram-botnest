// Браузерный smoke публичных страниц (docs/TEST_TRUST_PLAN.md, п.4).
//
// Продолжение tracker-smoke: там проверяется, что приложение вообще
// поднимается, здесь — что каждая публичная страница открывается прямой
// ссылкой и рендерит содержимое. Именно прямой заход ломается чаще всего:
// внутри приложения переход работает (роутер уже загружен), а ссылка из
// поисковика или мессенджера упирается в 404 или белый экран.
//
// Юнит-тесты этого не ловят в принципе: они рендерят компонент, минуя
// сборку, роутер и сервер статики.
import { test, expect } from './support/test';

// Гость: refresh без куки — 401, как у сервера. Ответы API — формы сервера
// (общий `test`, support/test.ts), падение страницы роняет тест. До ci-alarm
// #903 здесь был свой перехват `{}` на всё: /articles и /subscribe рисовали
// «Что-то пошло не так», и тест был зелёным — <h1> есть и у экрана падения,
// а ошибку, пойманную роутером, `pageerror` не видит.
test.use({ session: 'anonymous' });

// Публичные маршруты из webapp/src/App.tsx. Набор роутов выбирает хост:
// 127.0.0.1 — продукт schemehappens.ru (appRoutes), `?site=personal` — визитка
// kotlarewski.gr (personalRoutes). Юридические страницы включены намеренно: на
// них ведут ссылки из платёжной формы, входа и согласия, и их недоступность
// блокирует оплату и регистрацию.
const PUBLIC_ROUTES = [
  { path: '/', name: 'лендинг продукта' },
  { path: '/articles', name: 'список статей' },
  { path: '/tests', name: 'мини-тесты' },
  { path: '/subscribe', name: 'подписка' },
  { path: '/donate', name: 'пожертвование' },
  { path: '/privacy', name: 'политика конфиденциальности' },
  { path: '/offer', name: 'оферта' },
  { path: '/login', name: 'вход' },
  { path: '/', query: '?site=personal', name: 'визитка' },
  { path: '/reviews', query: '?site=personal', name: 'отзывы визитки' },
  { path: '/privacy', query: '?site=personal', name: 'политика на визитке' },
  { path: '/offer', query: '?site=personal', name: 'оферта на визитке' },
];

test.describe('браузерный smoke: публичные страницы открываются прямой ссылкой', () => {
  for (const route of PUBLIC_ROUTES) {
    test(`${route.name} (${route.path}${route.query ?? ''})`, async ({
      page,
    }) => {
      const res = await page.goto(route.path + (route.query ?? ''));
      expect(res?.status(), `HTTP-статус ${route.path}`).toBeLessThan(400);
      await expect(page.locator('#root')).not.toBeEmpty();
      // Непустой экран — ещё не та страница: путь, которого нет в наборе роутов
      // хоста, `*` уводит на вход или главную, и экран там тоже непустой
      // (инцидент 2026-10-22: /privacy на продукте открывал вход). Ждём
      // заголовок: у подменённой страницы он появляется уже после ухода.
      await expect(page.locator('h1').first()).toBeVisible();
      expect(new URL(page.url()).pathname, `адрес после ${route.path}`).toBe(
        route.path,
      );
    });
  }

  // b26: на продукте неизвестный путь — экран 404 с одной дорогой дальше (гостю — на главную),
  // а не молчаливый уход на вход. На визитке `*` по-прежнему ведёт на её главную.
  test('несуществующий путь — экран 404 с кнопкой на главную, а не пустота', async ({
    page,
  }) => {
    const unknown = '/nesuschestvuyuschiy-put-12345';
    const res = await page.goto(unknown);
    expect(res?.status()).toBeLessThan(400);
    await expect(
      page.getByRole('heading', { name: 'Такой страницы нет' }),
    ).toBeVisible();
    const home = page.getByRole('link', { name: 'На главную' });
    await expect(home).toHaveAttribute('href', '/');
    await home.click();
    await page.waitForURL((url) => url.pathname === '/');
  });

  test('визитка: несуществующий путь уводит на её главную', async ({
    page,
  }) => {
    await page.goto('/nesuschestvuyuschiy-put-12345?site=personal');
    await page.waitForURL((url) => url.pathname === '/');
    await expect(page.locator('#root')).not.toBeEmpty();
  });
});

// Регрессия 2026-09-16 (визитка kotlarewski.gr перед рекламной кампанией):
// обёртка лендинга с overflowX: hidden внутри #root { display: flex; height:
// 100vh } растягивалась на высоту экрана и становилась внутренним скроллером:
// страница «листалась», но window.scrollY оставался 0. Вид «Табличка на двери»
// (2026-12): восемь строк раскрываются с клавиатуры, на 390px нет горизонтальной
// прокрутки, тап-цели не меньше 44. jsdom раскладку не считает — только браузер.
test.describe('визитка практики: таблица строк', () => {
  test('после прокрутки window.scrollY > 0', async ({ page }) => {
    await page.goto('/?site=personal', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('.pq-sum').first()).toBeVisible();
    const viewport = page.viewportSize()!;
    await page.mouse.move(viewport.width / 2, viewport.height / 2);
    await page.mouse.wheel(0, viewport.height);
    await expect
      .poll(() => page.evaluate(() => window.scrollY), { timeout: 3000 })
      .toBeGreaterThan(0);
  });

  test('строка раскрывается с клавиатуры и закрывается обратно', async ({
    page,
  }) => {
    await page.goto('/?site=personal', { waitUntil: 'domcontentloaded' });
    const row = page.getByRole('button', { name: /^Подход/ });
    await expect(row).toHaveAttribute('aria-expanded', 'false');
    await row.focus();
    await page.keyboard.press('Enter');
    await expect(row).toHaveAttribute('aria-expanded', 'true');
    await expect(page.getByText('Тёплый контакт')).toBeVisible();
    await page.keyboard.press('Enter');
    await expect(row).toHaveAttribute('aria-expanded', 'false');
  });

  // На 127.0.0.1 «Записаться» уводит на сайт практики (хост не kotlarewski), поэтому блок открываем ссылкой #booking.
  test('запись скрыта, пока не нажали «Записаться»; #booking раскрывает её сразу', async ({
    page,
  }) => {
    await page.goto('/?site=personal', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('.pq-sum').first()).toBeVisible();
    await expect(page.locator('#booking')).toBeHidden();
    await page.goto('/?site=personal#booking', {
      waitUntil: 'domcontentloaded',
    });
    await expect(page.locator('#booking')).toBeVisible();
    await expect(page.locator('#booking-name')).toBeVisible();
  });

  for (const width of [390, 1280]) {
    test(`${width}px: нет горизонтальной прокрутки, строки и кнопки не ниже 44px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 844 });
      await page.goto('/?site=personal#booking', {
        waitUntil: 'domcontentloaded',
      });
      const rows = page.locator('.pq-sum');
      await expect(rows.first()).toBeVisible();
      for (let i = 0; i < (await rows.count()); i++) await rows.nth(i).click();
      const m = await page.evaluate(() => ({
        overflow:
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
        small: [
          ...document.querySelectorAll<HTMLElement>(
            '.pq-sum, .pq-btn, .pq-top a, .pq-top button, .pq-foot a, .pq-foot button',
          ),
        ]
          .filter((e) => e.getBoundingClientRect().height < 43.5)
          .map((e) => e.textContent),
      }));
      expect(m.overflow).toBe(0);
      expect(m.small).toEqual([]);
    });
  }
});

// Регрессия 2026-11: при ширине 390px /privacy и /offer были шире экрана —
// `scrollWidth` 482 на продукте и 487 на визитке. Таблица реквизитов держала
// колонку подписи в 220px, а длинные неразрывные значения раздвигали сетку
// (`webapp/src/legal/LegalLayout.tsx`). jsdom ширину не меряет — ловит только
// настоящий браузер.
test.describe('юридические страницы укладываются в экран телефона', () => {
  for (const route of PUBLIC_ROUTES.filter((r) =>
    ['/privacy', '/offer'].includes(r.path),
  )) {
    test(`${route.name}: нет горизонтального скролла при 390px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto(route.path + (route.query ?? ''));
      await expect(page.locator('h1').first()).toBeVisible();
      const overflow = await page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      );
      expect(overflow, `лишняя ширина ${route.path}`).toBe(0);
    });
  }
});
