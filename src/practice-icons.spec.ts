// Шов «HTML хоста → файлы иконок»: index.html из webapp, practiceDomainMiddleware,
// practiceIndexMiddleware и статика webapp/public в порядке AppModule. Каждая иконка
// из <head> обязана отдаваться непустым файлом своего типа, у визитки — только свои.
import express from 'express';
import request from 'supertest';
import { readFileSync } from 'fs';
import { join } from 'path';
import { practiceDomainMiddleware } from './practice-domain.middleware';
import { practiceIndexMiddleware } from './practice-index-html';
import { PRACTICE_ICON_LINKS, PRACTICE_ICON_REDIRECTS } from './practice-icons';

const WEBAPP = join(__dirname, '..', 'webapp');
const html = readFileSync(join(WEBAPP, 'index.html'), 'utf8');
const PRACTICE = 'kotlarewski.gr';
const PRODUCT = 'schemehappens.ru';

const app = express();
app.use(practiceDomainMiddleware);
app.get(
  '/',
  practiceIndexMiddleware(html, new Set([PRACTICE]), (text) =>
    Promise.resolve(text),
  ),
);
app.use(express.static(join(WEBAPP, 'public')));
app.get('/', (_req, res) => {
  res.type('html').send(html); // главная продукта: index.html, как у ServeStatic
});

const get = (path: string, host: string) =>
  request(app)
    .get(path)
    .set('Host', host)
    .buffer(true)
    .parse((res, done) => {
      const chunks: Buffer[] = [];
      res.on('data', (chunk: Buffer) => chunks.push(chunk));
      res.on('end', () => done(null, Buffer.concat(chunks)));
    });

const iconHrefs = (page: string): string[] =>
  [
    ...page
      .split('</head>')[0]
      .matchAll(/<link rel="(?:icon|apple-touch-icon)"[^>]*href="([^"]+)"/g),
  ].map((m) => m[1]);

async function expectFile(path: string, host: string, type: RegExp) {
  const res = await get(path, host);
  expect([path, res.status, res.headers['content-type']]).toEqual([
    path,
    200,
    expect.stringMatching(type),
  ]);
  expect((res.body as Buffer).length).toBeGreaterThan(0);
}

describe('иконки хостов: <head> и файлы', () => {
  it('визитка: в <head> только свои иконки, без манифеста продукта; каждая — непустой png', async () => {
    const page = (await get('/', PRACTICE)).body.toString('utf8');
    expect(iconHrefs(page)).toEqual([
      '/favicon-personal-192.png',
      '/favicon-personal-96.png',
      '/apple-touch-icon-personal.png',
    ]);
    expect(page).not.toContain('/favicon.svg');
    expect(page).not.toContain('rel="manifest"');
    for (const href of iconHrefs(page)) {
      await expectFile(href, PRACTICE, /^image\/png/);
    }
  });

  it('визитка: адреса иконок продукта (и /favicon.ico) — 301 на свою иконку', async () => {
    for (const [from, to] of PRACTICE_ICON_REDIRECTS) {
      const res = await get(from, PRACTICE);
      expect([from, res.status, res.headers.location]).toEqual([from, 301, to]);
      // С версией (?v=) — туда же: так их просит общий index.html продукта.
      const versioned = await get(`${from}?v=2`, PRACTICE);
      expect([from, versioned.status]).toEqual([from, 301]);
      await expectFile(to, PRACTICE, /^image\/png/);
    }
  });

  it('продукт: в <head> свои иконки с версией, каждая и /favicon.ico — непустой файл', async () => {
    const page = (await get('/', PRODUCT)).body.toString('utf8');
    expect(iconHrefs(page)).toEqual([
      '/favicon.svg?v=2',
      '/favicon-96.png?v=2',
      '/apple-touch-icon.png?v=2',
    ]);
    expect(page).toContain('rel="manifest"');
    await expectFile('/favicon.svg?v=2', PRODUCT, /^image\/svg\+xml/);
    await expectFile('/favicon-96.png?v=2', PRODUCT, /^image\/png/);
    await expectFile('/apple-touch-icon.png?v=2', PRODUCT, /^image\/png/);
    await expectFile('/favicon.ico', PRODUCT, /icon/);
  });

  it('applyPersonalSiteChrome на клиенте ставит те же файлы, что сервер', () => {
    const client = readFileSync(
      join(WEBAPP, 'src/utils/domainChrome.ts'),
      'utf8',
    );
    for (const link of PRACTICE_ICON_LINKS) {
      const href = /href="([^"]+)"/.exec(link)?.[1] ?? '';
      expect([href, client.includes(`'${href}'`)]).toEqual([href, true]);
    }
  });
});
