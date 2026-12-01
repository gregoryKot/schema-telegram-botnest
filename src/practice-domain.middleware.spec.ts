// Доменная стратегия практики (2026-09-16): kotlarewski.ru / www.* — 301 на
// .gr, kotlarewski.gr отдаёт ТОЛЬКО визитку (allow-list страниц/API ниже),
// весь продуктовый путь (включая /app) — 301 на schemehappens.ru,
// schemehappens.ru проходит насквозь без изменений.
import { Logger } from '@nestjs/common';
import { readFileSync } from 'fs';
import { join } from 'path';
import {
  practiceDomainMiddleware,
  PRACTICE_API_PREFIXES,
  PRACTICE_PAGES,
  PRACTICE_PAGE_PREFIXES,
} from './practice-domain.middleware';
import {
  LINKS_PAGE_ALIASES,
  LINKS_PAGE_PATH,
} from './practice-domain.redirects';

function run(
  hostname: string,
  path: string,
  originalUrl = path,
  method = 'GET',
  extraHeaders: Record<string, string> = {},
) {
  const req = {
    headers: { host: hostname, ...extraHeaders },
    path,
    originalUrl,
    method,
  } as never;
  const sent: {
    redirect?: [number, string];
    type?: string;
    body?: string;
  } = {};
  const res = {
    redirect: (code: number, url: string) => {
      sent.redirect = [code, url];
    },
    type(t: string) {
      sent.type = t;
      return this;
    },
    send: (body: string) => {
      sent.body = body;
    },
  } as never;
  let nextCalled = false;
  practiceDomainMiddleware(req, res, () => {
    nextCalled = true;
  });
  return { sent, nextCalled };
}

describe('practiceDomainMiddleware', () => {
  // Хост — только заголовок Host: клиентский X-Forwarded-Host решение не меняет.
  it('Host приложения + X-Forwarded-Host визитки → приложение, насквозь', () => {
    const { sent, nextCalled } = run(
      'schemehappens.ru',
      '/api/me',
      '/api/me',
      'GET',
      { 'x-forwarded-host': 'kotlarewski.gr' },
    );
    expect(nextCalled).toBe(true);
    expect(sent.redirect).toBeUndefined();
  });

  it('Host визитки + X-Forwarded-Host приложения → визитка (301 вне allow-list)', () => {
    const { sent, nextCalled } = run(
      'kotlarewski.gr',
      '/today',
      '/today',
      'GET',
      {
        'x-forwarded-host': 'schemehappens.ru',
      },
    );
    expect(nextCalled).toBe(false);
    expect(sent.redirect).toEqual([301, 'https://schemehappens.ru/today']);
  });

  it.each(['/api/me/x.js', '/api/auth/google.json', '/api/needs.css'])(
    'визитка: %s с точкой под /api не статика → 301 на канонический хост',
    (path) => {
      const { sent, nextCalled } = run('kotlarewski.gr', path);
      expect(nextCalled).toBe(false);
      expect(sent.redirect).toEqual([301, `https://schemehappens.ru${path}`]);
    },
  );

  it('визитка: /api/<из списка> проходит, статика /assets/x.js — как раньше', () => {
    expect(
      run('kotlarewski.gr', `${PRACTICE_API_PREFIXES[0]}`).nextCalled,
    ).toBe(true);
    expect(run('kotlarewski.gr', '/assets/x.js').nextCalled).toBe(true);
  });

  it('kotlarewski.ru → 301 на kotlarewski.gr с сохранением пути и query', () => {
    const { sent, nextCalled } = run(
      'kotlarewski.ru',
      '/articles',
      '/articles?utm=x',
    );
    expect(sent.redirect).toEqual([
      301,
      'https://kotlarewski.gr/articles?utm=x',
    ]);
    expect(nextCalled).toBe(false);
  });

  it('www.kotlarewski.ru тоже редиректится', () => {
    const { sent } = run('www.kotlarewski.ru', '/');
    expect(sent.redirect).toEqual([301, 'https://kotlarewski.gr/']);
  });

  it('kotlarewski.gr/sitemap.xml отдаёт мини-sitemap визитки, без продукта', () => {
    const { sent, nextCalled } = run('kotlarewski.gr', '/sitemap.xml');
    expect(sent.type).toBe('application/xml');
    expect(sent.body).toContain('<loc>https://kotlarewski.gr/</loc>');
    expect(sent.body).not.toContain('schemehappens');
    expect(sent.body).not.toContain('/articles');
    expect(nextCalled).toBe(false);
  });

  it('kotlarewski.gr/robots.txt закрывает продуктовые маршруты, sitemap свой', () => {
    const { sent } = run('kotlarewski.gr', '/robots.txt');
    expect(sent.type).toBe('text/plain');
    expect(sent.body).toContain('Disallow: /articles');
    expect(sent.body).toContain('Sitemap: https://kotlarewski.gr/sitemap.xml');
  });

  // Аудит 2026-10-11: «Allow: /$» закрывает только корень, а админка визитки
  // без явного Disallow оставалась открытой всем ботам.
  it('kotlarewski.gr/robots.txt закрывает админку, главная открыта', () => {
    const lines = (run('kotlarewski.gr', '/robots.txt').sent.body ?? '').split(
      '\n',
    );
    for (const p of ['/admin', '/booking-admin', '/articles-admin']) {
      expect(lines).toContain(`Disallow: ${p}`);
    }
    expect(lines).toContain('Allow: /$');
    expect(lines).not.toContain('Disallow: /');
  });

  it('kotlarewski.gr обычные пути проходят насквозь (SPA)', () => {
    const { sent, nextCalled } = run('kotlarewski.gr', '/');
    expect(sent.redirect).toBeUndefined();
    expect(sent.body).toBeUndefined();
    expect(nextCalled).toBe(true);
  });

  it('schemehappens.ru не трогаем — включая sitemap.xml', () => {
    const { sent, nextCalled } = run('schemehappens.ru', '/sitemap.xml');
    expect(sent.body).toBeUndefined();
    expect(nextCalled).toBe(true);
  });

  it('www.kotlarewski.gr → 301 на kotlarewski.gr', () => {
    const { sent } = run('www.kotlarewski.gr', '/');
    expect(sent.redirect).toEqual([301, 'https://kotlarewski.gr/']);
  });

  it('kotlarewski.gr/health проходит насквозь: проба живости не должна видеть 301', () => {
    const { sent, nextCalled } = run('kotlarewski.gr', '/health');
    expect(sent.redirect).toBeUndefined();
    expect(nextCalled).toBe(true);
  });

  it('kotlarewski.gr/api/health — такого маршрута нет, это не визитка → 301', () => {
    const { sent } = run('kotlarewski.gr', '/api/health');
    expect(sent.redirect).toEqual([301, 'https://schemehappens.ru/api/health']);
  });

  describe('визитка отдаёт только себя (allow-list)', () => {
    it.each(['/app', '/app/', '/app/assets/index.js', '/app/index.html'])(
      '%s → 301 на schemehappens.ru (мини-апп, всегда продуктовый)',
      (path) => {
        const { sent, nextCalled } = run('kotlarewski.gr', path);
        expect(sent.redirect).toEqual([301, `https://schemehappens.ru${path}`]);
        expect(nextCalled).toBe(false);
      },
    );

    it.each(['/login', '/link', '/tests', '/diary'])(
      '%s → 301 на schemehappens.ru (продуктовый маршрут, не в allow-list)',
      (path) => {
        const { sent, nextCalled } = run('kotlarewski.gr', path);
        expect(sent.redirect).toEqual([301, `https://schemehappens.ru${path}`]);
        expect(nextCalled).toBe(false);
      },
    );

    it('/auth/callback?x=1 → 301 с сохранением query', () => {
      const { sent } = run(
        'kotlarewski.gr',
        '/auth/callback',
        '/auth/callback?x=1',
      );
      expect(sent.redirect).toEqual([
        301,
        'https://schemehappens.ru/auth/callback?x=1',
      ]);
    });

    it('/api/auth/google?ticket=… → 301 (регрессия 2026-09-08, вход через OAuth с алиаса)', () => {
      const { sent, nextCalled } = run(
        'kotlarewski.gr',
        '/api/auth/google',
        '/api/auth/google?ticket=K7M2QX94',
      );
      expect(sent.redirect).toEqual([
        301,
        'https://schemehappens.ru/api/auth/google?ticket=K7M2QX94',
      ]);
      expect(nextCalled).toBe(false);
    });

    it.each(['/api/me', '/api/needs', '/api/therapy/tasks/all'])(
      '%s → 301 (продуктовый API, не в allow-list)',
      (path) => {
        const { sent, nextCalled } = run('kotlarewski.gr', path);
        expect(sent.redirect).toEqual([301, `https://schemehappens.ru${path}`]);
        expect(nextCalled).toBe(false);
      },
    );

    it.each(PRACTICE_API_PREFIXES)(
      '%s и %s/что-то → next (сам префикс и вложенный путь)',
      (prefix) => {
        const own = run('kotlarewski.gr', prefix);
        expect(own.nextCalled).toBe(true);
        expect(own.sent.redirect).toBeUndefined();

        const nested = run('kotlarewski.gr', `${prefix}/что-то`);
        expect(nested.nextCalled).toBe(true);
        expect(nested.sent.redirect).toBeUndefined();
      },
    );

    it('/api/bookingx → 301 (похожий, но незаконный префикс — не подстрока)', () => {
      const { sent, nextCalled } = run('kotlarewski.gr', '/api/bookingx');
      expect(sent.redirect).toEqual([
        301,
        'https://schemehappens.ru/api/bookingx',
      ]);
      expect(nextCalled).toBe(false);
    });

    // Правило №15: контрольные образцы к '/api/payment' — похожие, но
    // незаконные пути обязаны по-прежнему краснеть.
    it.each(['/api/paymentx', '/api/payments', '/api/payment-admin'])(
      '%s → 301 (похожий, но незаконный префикс — не подстрока)',
      (path) => {
        const { sent, nextCalled } = run('kotlarewski.gr', path);
        expect(sent.redirect).toEqual([301, `https://schemehappens.ru${path}`]);
        expect(nextCalled).toBe(false);
      },
    );

    it('POST /api/public-event → next: событие визитки не уходит в 301', () => {
      const { sent, nextCalled } = run(
        'kotlarewski.gr',
        '/api/public-event',
        '/api/public-event',
        'POST',
      );
      expect(nextCalled).toBe(true);
      expect(sent.redirect).toBeUndefined();
    });

    it('/api/public-eventx → 301 (похожий, но незаконный префикс — не подстрока)', () => {
      const { sent, nextCalled } = run(
        'kotlarewski.gr',
        '/api/public-eventx',
        '/api/public-eventx',
        'POST',
      );
      expect(sent.redirect).toEqual([
        301,
        'https://schemehappens.ru/api/public-eventx',
      ]);
      expect(nextCalled).toBe(false);
    });

    it('/api/client-errorsx → 301 (похожий, но незаконный префикс — не подстрока)', () => {
      const { sent, nextCalled } = run('kotlarewski.gr', '/api/client-errorsx');
      expect(sent.redirect).toEqual([
        301,
        'https://schemehappens.ru/api/client-errorsx',
      ]);
      expect(nextCalled).toBe(false);
    });

    it('/api/articles-admin-x → 301 (похожий, но незаконный префикс)', () => {
      const { sent, nextCalled } = run(
        'kotlarewski.gr',
        '/api/articles-admin-x',
      );
      expect(sent.redirect).toEqual([
        301,
        'https://schemehappens.ru/api/articles-admin-x',
      ]);
      expect(nextCalled).toBe(false);
    });

    it.each(PRACTICE_PAGES)('страница %s → next', (page) => {
      const { sent, nextCalled } = run('kotlarewski.gr', page);
      expect(nextCalled).toBe(true);
      expect(sent.redirect).toBeUndefined();
    });

    it.each(LINKS_PAGE_ALIASES)(
      'синоним %s?utm_source=instagram → 301 на /privet, строка запроса сохранена',
      (alias) => {
        const { sent, nextCalled } = run(
          'kotlarewski.gr',
          alias,
          `${alias}?utm_source=instagram`,
        );
        expect(sent.redirect).toEqual([301, '/privet?utm_source=instagram']);
        expect(nextCalled).toBe(false);
      },
    );

    it.each([
      ['/links', '/links', '/privet'],
      ['/links', '/links/?a=1&b=2', '/privet?a=1&b=2'],
      ['/hi', '/hi?utm_source=telegram', '/privet?utm_source=telegram'],
    ])('%s (%s) → 301 %s', (path, originalUrl, location) => {
      expect(run('kotlarewski.gr', path, originalUrl).sent.redirect).toEqual([
        301,
        location,
      ]);
    });

    it.each(['/hip', '/menu', '/links2'])(
      '%s — не синоним (матч по целому пути) → 301 на канонический хост',
      (path) => {
        expect(run('kotlarewski.gr', path).sent.redirect).toEqual([
          301,
          `https://schemehappens.ru${path}`,
        ]);
      },
    );

    it('schemehappens.ru/links визитку не знает — редирект синонима не действует', () => {
      const { sent, nextCalled } = run('schemehappens.ru', '/links');
      expect(sent.redirect).toBeUndefined();
      expect(nextCalled).toBe(true);
    });

    it('/articles/some-slug → next (страница с параметром)', () => {
      const { sent, nextCalled } = run('kotlarewski.gr', '/articles/some-slug');
      expect(nextCalled).toBe(true);
      expect(sent.redirect).toBeUndefined();
    });

    it('/donate/ (хвостовой слэш) → next, как /donate', () => {
      const { nextCalled } = run('kotlarewski.gr', '/donate/');
      expect(nextCalled).toBe(true);
    });

    it('/privacy2 → 301 (похожая, но незаконная страница)', () => {
      const { sent, nextCalled } = run('kotlarewski.gr', '/privacy2');
      expect(sent.redirect).toEqual([301, 'https://schemehappens.ru/privacy2']);
      expect(nextCalled).toBe(false);
    });

    it.each([
      '/assets/index-abc.js',
      '/favicon-personal-96.png',
      '/fonts/a.woff2',
      '/og-cover-v4.jpg', // og:image главной визитки
      '/gregory.jpg', // image в JSON-LD Person
    ])('статика %s → next', (path) => {
      const { sent, nextCalled } = run('kotlarewski.gr', path);
      expect(nextCalled).toBe(true);
      expect(sent.redirect).toBeUndefined();
    });

    it('/app/assets/index.js → 301, а не next (мини-апп важнее статики)', () => {
      const { sent, nextCalled } = run(
        'kotlarewski.gr',
        '/app/assets/index.js',
      );
      expect(sent.redirect).toEqual([
        301,
        'https://schemehappens.ru/app/assets/index.js',
      ]);
      expect(nextCalled).toBe(false);
    });
  });

  // Аудит 2026-10 (I1): allow-list действовал только на GET — запись
  // (POST/PUT/PATCH/DELETE) на алиасе доходила до любой ручки, включая
  // /api/auth/**. Сам middleware метод не различает, поэтому защиту держат
  // два теста: вердикт для записи и РЕГИСТРАЦИЯ на всех методах в AppModule.
  describe('запись на алиасе: allow-list действует на все методы', () => {
    it('POST /api/auth/refresh → 301 на канонический хост', () => {
      const { sent, nextCalled } = run(
        'kotlarewski.gr',
        '/api/auth/refresh',
        '/api/auth/refresh',
        'POST',
      );
      expect(sent.redirect).toEqual([
        301,
        'https://schemehappens.ru/api/auth/refresh',
      ]);
      expect(nextCalled).toBe(false);
    });

    // Запись клиента из приложения (#546) — продуктовый API под входом, на
    // визитке не открывается (правило №19). Контроль — сама /api/booking ниже.
    it.each([
      ['GET', '/api/client-booking'],
      ['POST', '/api/client-booking/book'],
    ])('%s %s на kotlarewski.gr → 301 на канонический хост', (method, path) => {
      const { sent, nextCalled } = run('kotlarewski.gr', path, path, method);
      expect(sent.redirect).toEqual([301, `https://schemehappens.ru${path}`]);
      expect(nextCalled).toBe(false);
    });

    it('POST /api/booking (запись на консультацию визитки) → проходит', () => {
      const { sent, nextCalled } = run(
        'kotlarewski.gr',
        '/api/booking',
        '/api/booking',
        'POST',
      );
      expect(sent.redirect).toBeUndefined();
      expect(nextCalled).toBe(true);
    });

    // ResultURL Robokassa (аудит 2026-10, security#16): POST формой с алиаса
    // обязан дойти до контроллера, а не получить 301 без тела.
    it.each([
      ['POST', '/api/payment/result'],
      ['GET', '/api/payment/success'],
      ['GET', '/api/payment/fail'],
    ])(
      '%s %s на kotlarewski.gr → проходит (вебхук/возврат Robokassa)',
      (method, path) => {
        const { sent, nextCalled } = run('kotlarewski.gr', path, path, method);
        expect(sent.redirect).toBeUndefined();
        expect(nextCalled).toBe(true);
      },
    );

    it.each(['DELETE', 'PATCH', 'PUT'])(
      '%s /api/therapy/x на алиасе → 301',
      (method) => {
        const { sent } = run(
          'kotlarewski.gr',
          '/api/therapy/x',
          '/api/therapy/x',
          method,
        );
        expect(sent.redirect?.[0]).toBe(301);
      },
    );

    // Читаем исходник, а не собираем AppModule: его импорт тянет весь граф
    // (jose и т. п.), а проверяется одна строка регистрации.
    it('AppModule вешает practiceDomainMiddleware на ВСЕ методы, не только GET', () => {
      const src = readFileSync(join(__dirname, 'app.module.ts'), 'utf8');
      const m = src.match(
        /\.apply\(practiceDomainMiddleware\)\s*\.forRoutes\([\s\S]*?\);/,
      );
      expect(m).not.toBeNull();
      expect(m![0]).toContain('RequestMethod.ALL');
      expect(m![0]).not.toContain('RequestMethod.GET');
    });
  });

  it('schemehappens.ru: /login, /app/, /api/auth/google проходят насквозь — allow-list алиаса не действует', () => {
    for (const path of ['/login', '/app/', '/api/auth/google']) {
      const { sent, nextCalled } = run('schemehappens.ru', path);
      expect(sent.redirect).toBeUndefined();
      expect(nextCalled).toBe(true);
    }
  });

  // Правило №4 CLAUDE.md: два места, обязанные совпадать, фиксируются
  // тестом. Источник правды на фронте — personalRoutes в webapp/src/App.tsx:
  // если там добавят страницу визитки и забудут middleware (или наоборот),
  // тест обязан упасть.
  describe('PRACTICE_PAGES/PRACTICE_PAGE_PREFIXES ⇄ personalRoutes (webapp/src/App.tsx)', () => {
    const appTsx = readFileSync(
      join(__dirname, '..', 'webapp/src/App.tsx'),
      'utf8',
    );
    const blockMatch = /const personalRoutes = \[([\s\S]*?)\n\];/.exec(appTsx);
    if (!blockMatch) {
      throw new Error(
        'блок `const personalRoutes = [ … ];` не найден в webapp/src/App.tsx — ' +
          'тест-сверка с PRACTICE_PAGES не может сработать, обнови регэксп теста',
      );
    }
    const block = blockMatch[1];
    const paths = [...block.matchAll(/path: '([^']+)'/g)].map((m) => m[1]);

    const pages = paths.filter((p) => p !== '*' && !p.includes(':'));
    const prefixes = paths
      .filter((p) => p.includes(':'))
      .map((p) => p.slice(0, p.lastIndexOf('/') + 1));

    it('страницы без параметра совпадают с PRACTICE_PAGES', () => {
      expect(new Set(pages)).toEqual(new Set(PRACTICE_PAGES));
    });

    // Синонимы страницы ссылок: сервер отвечает 301, SPA строит маршруты-редиректы
    // из своей копии списка — копии обязаны совпадать, а маршруты — строиться из неё.
    it('синонимы страницы ссылок: список и адрес совпадают с копией сайта, personalRoutes строит из неё маршруты', () => {
      const front = readFileSync(
        join(__dirname, '..', 'webapp/src/pages/links/linksAliases.ts'),
        'utf8',
      );
      const list =
        /LINKS_PAGE_ALIASES[^=]*= \[([^\]]*)\]/.exec(front)?.[1] ?? '';
      const frontAliases = [...list.matchAll(/'([^']+)'/g)].map((m) => m[1]);
      expect(frontAliases).toEqual([...LINKS_PAGE_ALIASES]);
      expect(/LINKS_PAGE_PATH = '([^']+)'/.exec(front)?.[1]).toBe(
        LINKS_PAGE_PATH,
      );
      expect(block).toContain('...LINKS_PAGE_ALIASES.map(');
      expect(pages).toContain(LINKS_PAGE_PATH);
      for (const alias of LINKS_PAGE_ALIASES) {
        expect(PRACTICE_PAGES).not.toContain(alias);
      }
    });

    it('префиксы страниц с параметром совпадают с PRACTICE_PAGE_PREFIXES', () => {
      expect(new Set(prefixes)).toEqual(new Set(PRACTICE_PAGE_PREFIXES));
    });
  });
});

// Регрессия: админка открывается на визитке, а /api/analytics/admin не было в
// allow-list — 301 на другой хост, в браузере «Failed to fetch», сервер молчал.
describe('админка на визитке: все её ручки в allow-list', () => {
  const read = (p: string) => readFileSync(join(__dirname, '..', p), 'utf8');
  const adminApiPaths = [
    ...read('webapp/src/api.ts').matchAll(/['`](\/api\/[a-z-]+\/admin)\b/g),
    ...read('webapp/src/pages/admin/analytics/analyticsApi.ts').matchAll(
      /\/api\/[a-z-]+\/admin\b/g,
    ),
  ].map((m) => m[1] ?? m[0]);

  it('нашлись ручки админки (иначе проверка пуста)', () => {
    expect(adminApiPaths).toEqual(
      expect.arrayContaining(['/api/analytics/admin', '/api/booking/admin']),
    );
  });

  it.each([...new Set(adminApiPaths)])('%s проходит на kotlarewski.gr', (p) => {
    expect(run('kotlarewski.gr', `${p}/x`).nextCalled).toBe(true);
  });

  it('/api/analytics вне админки на визитке по-прежнему 301', () => {
    expect(
      run('kotlarewski.gr', '/api/analytics/event').sent.redirect?.[0],
    ).toBe(301);
  });

  it('запрос с x-admin-key, ушедший в 301, — алерт; без ключа — тишина', () => {
    const spy = jest
      .spyOn(Logger.prototype, 'error')
      .mockImplementation(() => undefined);
    run('kotlarewski.gr', '/api/auth/x', '/api/auth/x', 'GET', {
      'x-admin-key': 'k',
    });
    expect(spy).toHaveBeenCalledWith(expect.stringContaining('/api/auth/x'));
    spy.mockClear();
    run('kotlarewski.gr', '/api/auth/x');
    expect(spy).not.toHaveBeenCalled();
    spy.mockRestore();
  });
});
