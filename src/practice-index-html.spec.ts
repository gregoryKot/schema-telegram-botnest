// Главная kotlarewski.gr глазами Telegram/Директа/поисковика: что реально
// уходит в <head> после practicePageHtml. До 2026-10 обложка шла с jsdelivr
// и несла «схема-терапевт», цену и schemehappens.ru, а JSON-LD (@id, url,
// image) указывал на продуктовый домен — визитка представлялась чужим адресом.
// До 2026-11 наоборот: карточка визитки (фото автора) стояла в самом
// index.html, и ссылка на продукт schemehappens.ru выглядела как визитка.
import { readFileSync } from 'fs';
import { join } from 'path';
import { landingPriceText } from './booking/landing-price';
import { REVALIDATE } from './infra/static-cache';
import {
  PRACTICE_PREVIEW_PAGES,
  practiceIndexMiddleware,
  practicePageHtml,
} from './practice-index-html';
import { PRACTICE_PREVIEW, practicePreviewHtml } from './practice-preview';

const WEBAPP = join(__dirname, '..', 'webapp');
const source = readFileSync(join(WEBAPP, 'index.html'), 'utf8');
const html = practicePageHtml(source, 'kotlarewski.gr', '/');

const metaIn =
  (page: string) =>
  (attr: 'property' | 'name', key: string): string | undefined =>
    new RegExp(`<meta ${attr}="${key}"\\s+content="([^"]*)"`).exec(page)?.[1];
const meta = metaIn(html);
const productMeta = metaIn(source);

// Размеры JPEG из маркера SOF (FFC0..FFC3) — без зависимостей.
function jpegSize(buf: Buffer): { width: number; height: number } {
  let i = 2;
  while (i < buf.length) {
    const marker = buf[i + 1];
    const len = buf.readUInt16BE(i + 2);
    if (marker >= 0xc0 && marker <= 0xc3) {
      return {
        height: buf.readUInt16BE(i + 5),
        width: buf.readUInt16BE(i + 7),
      };
    }
    i += 2 + len;
  }
  throw new Error('SOF не найден');
}

interface LdNode {
  '@id': string;
  url?: string;
  image?: string;
  sameAs?: string[];
  provider?: { '@id': string };
  availableChannel?: { serviceUrl: string };
}

describe('главная визитки kotlarewski.gr', () => {
  it('canonical и og:url — на визитку', () => {
    expect(html).toContain(
      '<link rel="canonical" href="https://kotlarewski.gr/" />',
    );
    expect(meta('property', 'og:url')).toBe('https://kotlarewski.gr/');
  });

  it('og:image и twitter:image — с собственного домена, не с CDN', () => {
    expect(meta('property', 'og:image')).toBe(
      'https://kotlarewski.gr/og-cover-v6.jpg',
    );
    expect(meta('name', 'twitter:image')).toBe(
      'https://kotlarewski.gr/og-cover-v6.jpg',
    );
    expect(html).not.toContain('jsdelivr');
  });

  it('файл обложки лежит в public и его размер совпадает с og:image:width/height', () => {
    const size = jpegSize(
      readFileSync(join(WEBAPP, 'public', 'og-cover-v6.jpg')),
    );
    expect(size).toEqual({ width: 1200, height: 630 });
    expect(meta('property', 'og:image:width')).toBe(String(size.width));
    expect(meta('property', 'og:image:height')).toBe(String(size.height));
    expect(meta('property', 'og:image:alt')).toBeTruthy();
  });

  it('JSON-LD: @id, url, serviceUrl и image — на kotlarewski.gr', () => {
    const ld = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(
      html,
    );
    const graph = (JSON.parse(ld![1]) as { '@graph': LdNode[] })['@graph'];
    const [person, service, faq] = graph;
    expect(person['@id']).toBe('https://kotlarewski.gr/#person');
    expect(person.url).toBe('https://kotlarewski.gr');
    expect(person.image).toBe('https://kotlarewski.gr/gregory.jpg');
    expect(person.sameAs).toContain('https://t.me/SchemeHappens');
    expect(service['@id']).toBe('https://kotlarewski.gr/#service');
    expect(service.url).toBe('https://kotlarewski.gr');
    expect(service.provider?.['@id']).toBe('https://kotlarewski.gr/#person');
    expect(service.availableChannel?.serviceUrl).toBe('https://kotlarewski.gr');
    expect(faq['@id']).toBe('https://kotlarewski.gr/#faq');
  });

  // FAQPage в разметке дословно равен видимому FAQ (FAQ_ITEMS, #900):
  // вопрос «Что такое «Всё по схеме»?» жил только в JSON-LD — Google требует,
  // чтобы разметка FAQ совпадала с текстом на странице.
  it('schemehappens — только канал в sameAs', () => {
    // Текст для робота (.seo-text) ссылается на статьи продукта — это не sameAs.
    const head = html.replace(/<div class="seo-text">[\s\S]*?<\/main>/, '');
    const hits = head.match(/[\w:/.#-]*schemehappens[\w:/.#-]*/gi) ?? [];
    expect(hits).toEqual(['https://t.me/SchemeHappens']);
  });

  it('коды подтверждения сайта (Дзен, Вебмастер) — те же, что в файле', () => {
    for (const key of ['zen-verification', 'yandex-verification']) {
      expect(productMeta('name', key)).toBeTruthy();
      expect(meta('name', key)).toBe(productMeta('name', key));
    }
  });

  it('нет самоназвания «психолог»/«терапевт» (правило №12)', () => {
    // Направление к ДРУГОМУ врачу из ответа FAQ законно (правило №12:
    // слово про других — можно); вырезаем ровно эту фразу, остальное — запрет.
    const REFERRAL = 'психотерапевту с медицинским дипломом';
    expect(html).toContain(REFERRAL);
    expect(html.split(REFERRAL).join('')).not.toMatch(/терапевт/i);
    expect(html).not.toMatch(/психолог(?!ическ|ия)/i);
    // Контроль: законная формула услуги по-прежнему на месте.
    expect(html).toMatch(/Психологическое консультирование/);
  });
});

// Карточка ссылки продукта — то, что index.html несёт по умолчанию на любом
// пути schemehappens.ru (краулер превью JS не исполняет).
describe('карточка ссылки: продукт в файле, визитка — подменой', () => {
  const CARD: readonly [
    'property' | 'name',
    string,
    keyof typeof PRACTICE_PREVIEW,
  ][] = [
    ['name', 'description', 'description'],
    ['property', 'og:site_name', 'siteName'],
    ['property', 'og:title', 'title'],
    ['property', 'og:description', 'description'],
    ['property', 'og:image', 'image'],
    ['property', 'og:image:alt', 'imageAlt'],
    ['name', 'twitter:title', 'title'],
    ['name', 'twitter:description', 'description'],
    ['name', 'twitter:image', 'image'],
  ];

  it('в файле — карточка продукта с обложкой со своего домена', () => {
    expect(productMeta('property', 'og:site_name')).toBe('Всё по схеме');
    expect(productMeta('property', 'og:image')).toBe(
      'https://schemehappens.ru/og-app-v3.jpg',
    );
    expect(productMeta('name', 'twitter:image')).toBe(
      'https://schemehappens.ru/og-app-v3.jpg',
    );
    for (const [attr, key] of CARD) {
      expect(productMeta(attr, key)).not.toMatch(/kotlarewski|Котляревск/i);
    }
  });

  it('обложка продукта лежит в public и того же размера, что в og:image:width/height', () => {
    const size = jpegSize(
      readFileSync(join(WEBAPP, 'public', 'og-app-v3.jpg')),
    );
    expect(size).toEqual({
      width: Number(productMeta('property', 'og:image:width')),
      height: Number(productMeta('property', 'og:image:height')),
    });
  });

  it('заголовок вкладки: в файле — продукт без имени автора, у визитки — свой', () => {
    const titleOf = (page: string) => /<title>([^<]*)<\/title>/.exec(page)?.[1];
    expect(titleOf(source)).toBe('Всё по схеме — инструмент схема-терапии');
    expect(titleOf(source)).not.toMatch(/Котляревск/i);
    expect(titleOf(practicePreviewHtml(source))).toBe(PRACTICE_PREVIEW.title);
  });

  it('экран загрузки со знаком продукта есть в файле, у визитки вырезан', () => {
    expect(source).toContain('<div id="boot">');
    const page = practicePreviewHtml(source);
    expect(page).not.toContain('id="boot"');
    expect(page).toContain('<div id="root"></div>');
  });

  it('картинки запуска iOS со знаком продукта есть в файле, у визитки вырезаны', () => {
    expect(source).toContain('rel="apple-touch-startup-image"');
    expect(practicePreviewHtml(source)).not.toContain(
      'apple-touch-startup-image',
    );
    expect(practicePageHtml(source, 'kotlarewski.gr', '/')).not.toContain(
      '/splash/',
    );
  });

  it('визитка подменяет каждый тег карточки (тег из файла не пропал)', () => {
    const swapped = metaIn(practicePreviewHtml(source));
    for (const [attr, key, field] of CARD) {
      // Контроль: в файле стоит другое значение — иначе подмена не доказана.
      expect(productMeta(attr, key)).not.toBe(PRACTICE_PREVIEW[field]);
      expect(swapped(attr, key)).toBe(PRACTICE_PREVIEW[field]);
    }
  });
});

// Решение владельца 2026-10-24: /reviews визитки в поиске. Сырой HTML страницы
// (его читают Telegram и поисковик без JS) обязан нести свой canonical, иначе
// /reviews объявляет себя копией главной продукта и в выдачу не попадает.
describe('practiceIndexMiddleware: страницы визитки', () => {
  // Цена сессии в админке — 4 500 ₽ (так её отдаст PricingService.landingText).
  const landingText = (text: string) =>
    Promise.resolve(landingPriceText(text, { RUB: 4500 }));
  const run = async (
    hostname: string,
    path: string,
    page: string | null = source,
    forwarded?: string,
  ) => {
    const sent: { body?: string } = {};
    const headers: Record<string, string> = {};
    let nextCalled = false;
    const res = {
      setHeader: (name: string, value: string) => {
        headers[name] = value;
      },
      send: (body: string) => {
        sent.body = body;
      },
    } as never;
    await practiceIndexMiddleware(
      page,
      new Set(['kotlarewski.gr']),
      landingText,
    )(
      {
        headers: { host: hostname, 'x-forwarded-host': forwarded },
        path,
      } as never,
      res,
      () => {
        nextCalled = true;
      },
    );
    const body = sent.body ?? '';
    return {
      canonical: /rel="canonical" href="([^"]+)"/.exec(body)?.[1],
      image: metaIn(body)('property', 'og:image'),
      headers,
      nextCalled,
      body,
    };
  };

  it('подложный X-Forwarded-Host визитки на хосте приложения → дальше', async () => {
    const r = await run(
      'schemehappens.ru',
      '/reviews',
      source,
      'kotlarewski.gr',
    );
    expect(r.nextCalled).toBe(true);
  });

  it('/reviews и /reviews/ — canonical на саму страницу', async () => {
    expect((await run('kotlarewski.gr', '/reviews')).canonical).toBe(
      'https://kotlarewski.gr/reviews',
    );
    expect((await run('kotlarewski.gr', '/reviews/')).canonical).toBe(
      'https://kotlarewski.gr/reviews',
    );
  });

  it('/index.html на визитке — head визитки, на продукте — дальше', async () => {
    const r = await run('kotlarewski.gr', '/index.html');
    expect(r.nextCalled).toBe(false);
    expect(r.canonical).toBe('https://kotlarewski.gr/');
    expect(r.body).toBe((await run('kotlarewski.gr', '/')).body);
    expect((await run('schemehappens.ru', '/index.html')).nextCalled).toBe(
      true,
    );
  });

  it('главная — canonical на главную визитки', async () => {
    expect((await run('kotlarewski.gr', '/')).canonical).toBe(
      'https://kotlarewski.gr/',
    );
  });

  it('главная — карточка визитки и ревалидация, как у index.html из ServeStatic', async () => {
    const page = await run('kotlarewski.gr', '/');
    expect(page.image).toBe(PRACTICE_PREVIEW.image);
    expect(page.headers['Cache-Control']).toBe(REVALIDATE);
  });

  it('цена сессии — из админки, а не из файла: оффер JSON-LD и ответ FAQ', async () => {
    const { body } = await run('kotlarewski.gr', '/');
    expect(body).toContain('"price":"4500"');
    expect(body).toContain('(50 минут) – 4 500 ₽.');
  });

  it('/ — текст страницы в #root для робота, /reviews — без него', () => {
    expect(html).toMatch(
      /<div class="seo-text"><main><h1>Григорий Котляревский<\/h1>/,
    );
    expect(
      practicePageHtml(source, 'kotlarewski.gr', '/reviews'),
    ).not.toContain('class="seo-text"');
  });

  // Ссылку на /book отправляют клиентам в мессенджер: карточка — визитки, а
  // canonical страницы вне поиска остаётся как в файле.
  it('/book — карточка визитки, canonical не трогаем', async () => {
    const page = await run('kotlarewski.gr', '/book');
    expect(page.nextCalled).toBe(false);
    expect(page.image).toBe(PRACTICE_PREVIEW.image);
    expect(page.canonical).toBe('https://schemehappens.ru/');
  });

  it('каждая страница визитки — с карточкой визитки', async () => {
    expect(PRACTICE_PREVIEW_PAGES).toEqual(
      expect.arrayContaining([
        '/',
        '/privet',
        '/reviews',
        '/book',
        '/donate',
        '/privacy',
      ]),
    );
    for (const path of PRACTICE_PREVIEW_PAGES) {
      expect([path, (await run('kotlarewski.gr', path)).image]).toEqual([
        path,
        PRACTICE_PREVIEW.image,
      ]);
    }
  });

  it('продуктовый хост, /articles (у ArticleSeoMiddleware) и нет сборки — дальше', async () => {
    expect((await run('schemehappens.ru', '/reviews')).nextCalled).toBe(true);
    expect((await run('schemehappens.ru', '/')).nextCalled).toBe(true);
    expect((await run('kotlarewski.gr', '/articles')).nextCalled).toBe(true);
    expect((await run('kotlarewski.gr', '/reviews', null)).nextCalled).toBe(
      true,
    );
  });
});

describe('theme-color визитки', () => {
  it('бумага визитки вместо продуктовой, как в webapp/public/theme.js', () => {
    const src = readFileSync(
      join(__dirname, '..', 'webapp', 'index.html'),
      'utf8',
    );
    expect(src).toContain('content="#14141a"'); // продуктовый тёмный — его визитка меняет
    const page = practicePreviewHtml(src);
    expect(page).toContain(
      '<meta name="theme-color" content="#ffffff" media="(prefers-color-scheme: light)" />',
    );
    expect(page).toContain(
      '<meta name="theme-color" content="#111111" media="(prefers-color-scheme: dark)" />',
    );
    expect(page).toContain('id="theme-color-meta" content="#ffffff"');
    expect(page).not.toMatch(/theme-color[^>]*#(f6f2eb|14141a)/);
  });
});
