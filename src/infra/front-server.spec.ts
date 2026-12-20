// Front на публичном порту (deploy/front-server.mjs). Держит порт 3000 всю жизнь
// контейнера: пока приложение не подняло внутренний APP_PORT — отдаёт страницу
// техработ (клиент не видит generic-503 Amvera); поднялось — прозрачно
// проксирует. Запускаем реальным процессом (как в контейнере): это
// dependency-free .mjs вне сборки Nest.
import { execFileSync, spawn, ChildProcess } from 'child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'fs';
import { createServer, request, Server } from 'http';
import { AddressInfo } from 'net';
import { tmpdir } from 'os';
import { join } from 'path';
import { PRACTICE_ALIAS_HOSTS } from '../practice-domain.middleware';
import {
  REFUSED_PORT,
  listenWithRetry,
  reservePort,
} from '../test-support/ephemeral-port';

const FRONT = join(process.cwd(), 'deploy', 'front-server.mjs');
const FRONT_STATIC = join(process.cwd(), 'deploy', 'front-static.mjs');
const MAINTENANCE_PAGE = join(process.cwd(), 'deploy', 'maintenance-page.mjs');
const CRAWLER = join(process.cwd(), 'deploy', 'crawler-maintenance.mjs');
const YANDEX_UA =
  'Mozilla/5.0 (compatible; YandexBot/3.0; +http://yandex.com/bots)';

// Поднимает front с заданным APP_PORT на эфемерном публичном порту (PORT=0),
// вычитывает реальный порт из лога. С distDir или reason — через startFront() в
// инлайн-модуле: так спек подкладывает свою сборку визитки вместо webapp/dist и
// причину техработ, которую в контейнере держит супервизор (entrypoint.mjs).
function launchFront(appPort: number, distDir?: string, reason?: string) {
  const opts =
    `port: 0, appPort: ${appPort}` +
    (distDir ? `, distDir: ${JSON.stringify(distDir)}` : '') +
    (reason ? `, reason: () => ${JSON.stringify(reason)}` : '');
  const args =
    distDir || reason
      ? [
          '--input-type=module',
          '-e',
          `import { startFront } from ${JSON.stringify(FRONT)};` +
            `startFront({ ${opts} });`,
        ]
      : [FRONT];
  const proc: ChildProcess = spawn('node', args, {
    env: { ...process.env, PORT: '0', APP_PORT: String(appPort) },
  });
  const port = new Promise<number>((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error('front не поднялся за 5с')),
      5000,
    );
    proc.stderr?.on('data', (buf: Buffer) => {
      const m = buf.toString().match(/поднят на порту (\d+)/);
      if (m) {
        clearTimeout(timer);
        resolve(Number(m[1]));
      }
    });
    proc.on('error', reject);
  });
  return { proc, port };
}

describe('front-server (публичный порт: техработы ⇄ проброс)', () => {
  const alive: ChildProcess[] = [];
  const servers: Server[] = [];
  afterEach(async () => {
    while (alive.length) alive.pop()?.kill('SIGKILL');
    await Promise.all(
      servers
        .splice(0)
        .map((s) => new Promise<void>((r) => s.close(() => r()))),
    );
  });

  it('приложение не поднято → страница техработ 200 на любом маршруте', async () => {
    // APP_PORT указывает в никуда (нет апстрима).
    const { proc, port } = launchFront(REFUSED_PORT);
    alive.push(proc);
    const frontPort = await port;

    for (const path of ['/', '/app', '/api/settings', '/health']) {
      const res = await fetch(`http://127.0.0.1:${frontPort}${path}`);
      expect(res.status).toBe(200);
      expect(res.headers.get('cache-control')).toContain('no-store');
      expect(res.headers.get('content-type')).toContain('text/html');
      // Front сам по себе (без супервизора) причины не знает — заголовка нет.
      expect(res.headers.get('x-maintenance-reason')).toBeNull();
      const html = await res.text();
      expect(html).toContain('технические работы');
      expect(html).toContain('Всё по схеме');
    }
  }, 10000);

  it('приложение слушает APP_PORT → front прозрачно проксирует (не техработы)', async () => {
    // Фейковый апстрим «приложения».
    const upstream = createServer((req, res) => {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: true, path: req.url }));
    });
    servers.push(upstream);
    const upstreamPort = await new Promise<number>((resolve) =>
      upstream.listen(0, '127.0.0.1', () =>
        resolve((upstream.address() as AddressInfo).port),
      ),
    );

    const { proc, port } = launchFront(upstreamPort);
    alive.push(proc);
    const frontPort = await port;

    const res = await fetch(`http://127.0.0.1:${frontPort}/api/thing`);
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toContain('application/json');
    expect(await res.json()).toEqual({ ok: true, path: '/api/thing' });
  }, 10000);

  it('старт: сперва техработы, апстрим поднялся позже → далее проброс (окно старта закрыто)', async () => {
    // Порт будущего апстрима нужен до его старта (front стартует первым).
    // Константа (было 58123) лежала в эфемерном диапазоне и мигала: номер
    // берётся у ядра, поздний бинд — с ретраями (test-support/ephemeral-port.ts).
    const APP_PORT = await reservePort();
    const { proc, port } = launchFront(APP_PORT);
    alive.push(proc);
    const frontPort = await port;

    // Апстрима ещё нет — техработы.
    const before = await fetch(`http://127.0.0.1:${frontPort}/`);
    expect(await before.text()).toContain('технические работы');

    // Приложение «поднялось».
    const upstream = await listenWithRetry(
      () => createServer((_req, res) => res.end('APP-UP')),
      APP_PORT,
    );
    servers.push(upstream);

    // Новое соединение уже проксируется на приложение.
    const after = await fetch(`http://127.0.0.1:${frontPort}/`);
    expect(await after.text()).toBe('APP-UP');
  }, 10000);

  describe('статика в окне старта (файлы сборки — всем, страницы — визитке)', () => {
    let root: string;
    let dist: string;
    beforeAll(() => {
      root = mkdtempSync(join(tmpdir(), 'front-static-'));
      dist = join(root, 'dist');
      mkdirSync(join(dist, 'assets'), { recursive: true });
      writeFileSync(join(dist, 'index.html'), '<!doctype html>VISITKA-INDEX');
      writeFileSync(
        join(dist, 'assets', 'index-AbCdEf12.js'),
        'console.log(1)',
      );
      writeFileSync(join(dist, 'robots.txt'), 'PRODUCT-ROBOTS');
      writeFileSync(join(root, 'secret.txt'), 'SECRET');
    });
    afterAll(() => rmSync(root, { recursive: true, force: true }));

    type Hit = {
      status: number;
      type: string;
      cache: string;
      reason?: string;
      retryAfter?: string;
      body: string;
    };
    // fetch не даёт подменить Host — сырой http.request.
    function hit(
      port: number,
      path: string,
      host: string,
      method = 'GET',
      ua = 'Mozilla/5.0 (iPhone) Safari/604.1',
    ) {
      return new Promise<Hit>((resolve, reject) => {
        const headers = { Host: host, 'User-Agent': ua };
        const req = request(
          { port, host: '127.0.0.1', path, method, headers },
          (res) => {
            let body = '';
            res.on('data', (c: Buffer) => (body += c.toString()));
            res.on('end', () =>
              resolve({
                status: res.statusCode ?? 0,
                type: String(res.headers['content-type']),
                cache: String(res.headers['cache-control']),
                reason: res.headers['x-maintenance-reason'] as
                  string | undefined,
                retryAfter: res.headers['retry-after'],
                body,
              }),
            );
          },
        );
        req.on('error', reject);
        req.end();
      });
    }

    it('kotlarewski.gr: страницы — index.html, файлы сборки — с диска', async () => {
      const { proc, port } = launchFront(REFUSED_PORT, dist);
      alive.push(proc);
      const p = await port;

      for (const path of ['/', '/book', '/articles/some-slug?utm=ad']) {
        const res = await hit(p, path, 'kotlarewski.gr');
        expect(res.status).toBe(200);
        expect(res.type).toContain('text/html');
        expect(res.body).toContain('VISITKA-INDEX');
      }
      const js = await hit(
        p,
        '/assets/index-AbCdEf12.js',
        'kotlarewski.gr:443',
      );
      expect(js.type).toContain('javascript');
      expect(js.body).toBe('console.log(1)');
      expect((await hit(p, '/nope.png', 'kotlarewski.gr')).status).toBe(404);
      // Выход из dist по закодированному «..» не читает соседний файл.
      const escape = await hit(p, '/..%2fsecret.txt', 'kotlarewski.gr');
      expect(escape.body).not.toContain('SECRET');
    }, 10000);

    it('продукт, API, /app, /health, robots и запись — техработы даже на визитке', async () => {
      const { proc, port } = launchFront(REFUSED_PORT, dist);
      alive.push(proc);
      const p = await port;

      const cases: [string, string, string?][] = [
        ['/', 'schemehappens.ru'],
        ['/book', 'schemehappens.ru'],
        ['/api/booking/options', 'kotlarewski.gr'],
        ['/app', 'kotlarewski.gr'],
        ['/health', 'kotlarewski.gr'],
        ['/robots.txt', 'kotlarewski.gr'],
        ['/', 'kotlarewski.gr', 'POST'],
      ];
      for (const [path, host, method] of cases) {
        const res = await hit(p, path, host, method);
        expect(res.status).toBe(200);
        expect(res.body).toContain('технические работы');
        expect(res.body).not.toContain('VISITKA-INDEX');
      }
    }, 10000);

    // Инцидент 2026-11-04: HTML пришёл до окна выкладки, а его CSS/JS — сюда,
    // пока Nest этого контейнера стартует или погашен. Файл сборки
    // получает файл или 404, не HTML техработ: с nosniff браузер молча
    // выбросил бы стиль, и страница открылась бы без стилей.
    it('продукт: файл сборки — с диска или 404, страницы и API — техработы', async () => {
      const { proc, port } = launchFront(REFUSED_PORT, dist);
      alive.push(proc);
      const p = await port;
      const host = 'schemehappens.ru';

      const js = await hit(p, '/assets/index-AbCdEf12.js', host);
      expect(js.status).toBe(200);
      expect(js.type).toContain('javascript');
      expect(js.body).toBe('console.log(1)');
      // Чужой хеш — в этой сборке файла нет: 404, который не закэшируется.
      const miss = await hit(p, '/assets/missing-AbCdEf12.css', host);
      expect(miss.status).toBe(404);
      expect(miss.cache).toBe('no-store');
      expect(miss.body).not.toContain('технические работы');
      // Контроль: страницам продукта, его .html и API нужен бэкенд.
      const pages = ['/robots.txt', '/health', '/api/x', '/', '/donate'];
      for (const path of [...pages, '/index.html']) {
        const res = await hit(p, path, host);
        expect(res.status).toBe(200);
        expect(res.body).toContain('технические работы');
      }
    }, 10000);

    it('сборки визитки нет → и на её хосте техработы, а не пустой ответ', async () => {
      const { proc, port } = launchFront(REFUSED_PORT, join(root, 'missing'));
      alive.push(proc);
      const res = await hit(await port, '/', 'kotlarewski.gr');
      expect(res.body).toContain('технические работы');
    }, 10000);

    // Аудит 2026-10, «Красный смок не говорит, что именно лежит»: упавший
    // migrate deploy и крашлуп снаружи были неразличимы. Причину держит
    // супервизор (supervisor-status.mjs), front ставит её заголовком только на
    // страницу техработ; смок прода её печатает (prod-smoke.yml).
    it('причина техработ — заголовком X-Maintenance-Reason на странице техработ, не на файлах', async () => {
      const { proc, port } = launchFront(REFUSED_PORT, dist, 'migrate-failed');
      alive.push(proc);
      const p = await port;
      for (const path of ['/health', '/api/settings', '/today']) {
        const res = await hit(p, path, 'schemehappens.ru');
        expect(res.body).toContain('технические работы');
        expect(res.reason).toBe('migrate-failed');
      }
      const js = await hit(p, '/assets/index-AbCdEf12.js', 'schemehappens.ru');
      expect(js.status).toBe(200);
      expect(js.reason).toBeUndefined();
    }, 10000);

    // Яндекс, обход 24.11.2026: робот попал на перезапуск и получил 200 с
    // noindex — статья и тесты ушли как «запрещён тегом noindex».
    it('робот на техработах получает 503 + Retry-After, человек — 200', async () => {
      const { proc, port } = launchFront(REFUSED_PORT, dist, 'app-starting');
      alive.push(proc);
      const p = await port;
      const host = 'schemehappens.ru';
      for (const path of ['/articles/x', '/tests/burnout', '/']) {
        const bot = await hit(p, path, host, 'GET', YANDEX_UA);
        expect(bot.status).toBe(503);
        expect(bot.retryAfter).toBe('300');
        expect(bot.reason).toBe('app-starting');
        expect(bot.body).toContain('технические работы');
        const human = await hit(p, path, host);
        expect(human.status).toBe(200);
        expect(human.retryAfter).toBeUndefined();
      }
      // Файл сборки и визитка роботу — как всем, с диска.
      const js = await hit(
        p,
        '/assets/index-AbCdEf12.js',
        host,
        'GET',
        YANDEX_UA,
      );
      expect(js.status).toBe(200);
      const card = await hit(p, '/', 'kotlarewski.gr', 'GET', YANDEX_UA);
      expect(card.body).toContain('VISITKA-INDEX');
    }, 10000);

    it('isCrawler: боты поисковиков — да, люди с похожими словами в UA — нет', () => {
      const bots = [
        YANDEX_UA,
        'Mozilla/5.0 (compatible; YandexImages/3.0; +http://yandex.com/bots)',
        'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
        'Mozilla/5.0 (compatible; Google-InspectionTool/1.0;)',
        'Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)',
        'Mozilla/5.0 (Macintosh) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/13.1 Safari/605.1.15 (Applebot/0.1)',
      ];
      const people = [
        'Mozilla/5.0 (Linux; Android 10; CUBOT X30) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36',
        'Mozilla/5.0 (Windows NT 10.0) AppleWebKit/537.36 Chrome/120 YaBrowser/24.1.0.0 Safari/537.36',
        'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Chrome/120 YandexSearch/24.10 Mobile Safari/537.36',
        '',
      ];
      const out = execFileSync('node', [
        '--input-type=module',
        '-e',
        `import { isCrawler } from ${JSON.stringify(CRAWLER)};` +
          `console.log(JSON.stringify(${JSON.stringify([...bots, ...people])}.map(isCrawler)));`,
      ]).toString();
      expect(JSON.parse(out)).toEqual([
        ...bots.map(() => true),
        ...people.map(() => false),
      ]);
    });

    it('в заголовок попадает только известное слово (без инъекции заголовков)', () => {
      const out = execFileSync('node', [
        '--input-type=module',
        '-e',
        `import { withReason } from ${JSON.stringify(MAINTENANCE_PAGE)};` +
          `const raw = Buffer.from('HTTP/1.1 200 OK\\r\\nA: b\\r\\n\\r\\nBODY');` +
          `const r = (x) => withReason(raw, x).toString();` +
          `console.log(JSON.stringify([r('crashloop-parked'), r('evil\\r\\nSet-Cookie: x=1'), r(null), r('toString')]));`,
      ]).toString();
      const [known, injected, none, proto] = JSON.parse(out) as string[];
      expect(known).toBe(
        'HTTP/1.1 200 OK\r\nA: b\r\nX-Maintenance-Reason: crashloop-parked\r\n\r\nBODY',
      );
      expect(injected).toBe('HTTP/1.1 200 OK\r\nA: b\r\n\r\nBODY');
      expect(none).toBe(injected);
      expect(proto).toBe(injected);
    });

    it('хосты визитки во front совпадают с PRACTICE_ALIAS_HOSTS (правило №4)', () => {
      const out = execFileSync('node', [
        '--input-type=module',
        '-e',
        `import { VISITKA_HOSTS } from ${JSON.stringify(FRONT_STATIC)};` +
          'console.log(JSON.stringify([...VISITKA_HOSTS]));',
      ]).toString();
      expect((JSON.parse(out) as string[]).sort()).toEqual(
        [...PRACTICE_ALIAS_HOSTS].sort(),
      );
    });
  });
});
