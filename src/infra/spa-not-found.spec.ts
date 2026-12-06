// Мягкий 404: путь вне маршрутов продукта — 404 с тем же index.html, известный
// путь и файл сборки — как раньше. Через настоящий загрузчик @nestjs/serve-static
// (фолбэк обязан сохранить выставленный статус) и конвейер middleware Nest.
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'fs';
import { tmpdir } from 'os';
import { dirname, join } from 'path';
import {
  type DynamicModule,
  type INestApplication,
  type MiddlewareConsumer,
  Module,
  type NestModule,
} from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { ServeStaticModule } from '@nestjs/serve-static';
import request from 'supertest';
import { siteStaticFactory } from './site-static';
import { APP_ROUTE_PATTERNS, configureSpaNotFound } from './spa-not-found';

const MARKER = 'SITE-INDEX-MARKER';

@Module({})
class SiteModule implements NestModule {
  static dist = '';
  static forDist(dist: string): DynamicModule {
    SiteModule.dist = dist;
    const landingText = (html: string) => Promise.resolve(html);
    return {
      module: SiteModule,
      imports: [
        ServeStaticModule.forRoot(...siteStaticFactory(dist)({ landingText })),
      ],
    };
  }

  configure(consumer: MiddlewareConsumer): void {
    configureSpaNotFound(consumer, SiteModule.dist);
  }
}

describe('APP_ROUTE_PATTERNS = appRoutes из App.tsx', () => {
  it('списки совпадают', () => {
    const app = readFileSync(
      join(__dirname, '../../webapp/src/App.tsx'),
      'utf8',
    );
    // Разбор как в webapp/src/test-support/appRoutes.ts (ESM, jest бэка его не грузит).
    const block = /const appRoutes = \[([\s\S]*?)\n\];/.exec(app)?.[1] ?? '';
    const routes = [...block.matchAll(/path:\s*'([^']+)'/g)]
      .map((m) => m[1])
      .filter((p) => p !== '*');
    expect([...APP_ROUTE_PATTERNS].sort()).toEqual([...new Set(routes)].sort());
  });
});

describe('мягкий 404 через ServeStatic', () => {
  let dist: string;
  let app: INestApplication;
  const get = (url: string, host = 'schemehappens.ru') =>
    request(app.getHttpServer()).get(url).set('Host', host);

  beforeAll(async () => {
    dist = mkdtempSync(join(tmpdir(), 'spa-404-'));
    for (const [rel, body] of Object.entries({
      'index.html': `<!doctype html>${MARKER}`,
      'robots.txt': 'User-agent: *',
      'install/clip.mp4': 'mp4',
    })) {
      mkdirSync(dirname(join(dist, rel)), { recursive: true });
      writeFileSync(join(dist, rel), body);
    }
    app = await NestFactory.create(SiteModule.forDist(dist), {
      logger: false,
      abortOnError: false,
    });
    await app.init();
  });

  afterAll(async () => {
    await app.close();
    rmSync(dist, { recursive: true, force: true });
  });

  it.each([
    '/',
    '/today',
    '/Today/',
    '/articles/any-slug',
    '/cabinet/42/plan',
    '/tests',
  ])('маршрут SPA %s → 200 index.html', async (path) => {
    const res = await get(path);
    expect(res.status).toBe(200);
    expect(res.text).toContain(MARKER);
  });

  it.each(['/nonexistent-xyz', '/today/extra', '/apple-touch-icon-precomposed.png'])(
    'чужой путь %s → 404 с тем же index.html',
    async (path) => {
      const res = await get(path);
      expect(res.status).toBe(404);
      expect(res.headers['content-type']).toMatch(/text\/html/);
      expect(res.text).toContain(MARKER);
    },
  );

  it('файл сборки и визитка — 200', async () => {
    expect((await get('/robots.txt')).status).toBe(200);
    expect((await get('/install/clip.mp4')).status).toBe(200);
    expect((await get('/nonexistent-xyz', 'kotlarewski.gr')).status).toBe(200);
  });
});
