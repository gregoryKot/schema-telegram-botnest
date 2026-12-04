import { readFileSync } from 'fs';
import { join } from 'path';
import { practicePreviewHtml } from '../practice-preview';
import {
  buildArticlesListBody,
  injectSeo,
  lastModified,
} from './article-seo.render';
import {
  buildArticleBody,
  buildArticleByline,
  buildArticleJsonLd,
} from './article-seo.page';

const ARTICLE = {
  slug: 'a-b',
  title: 'Заголовок',
  description: 'Описание',
  content: '<p>Текст</p><script>alert(1)</script>',
  date: new Date('2025-05-10T00:00:00.000Z'),
};

const articleNode = (ld: ReturnType<typeof buildArticleJsonLd>) =>
  ld['@graph'][0] as { datePublished?: string; dateModified?: string };

describe('lastModified / buildArticleJsonLd', () => {
  it('берёт более позднюю дату: updatedAt после date', () => {
    const updatedAt = new Date('2026-09-01T00:00:00.000Z');
    expect(lastModified({ ...ARTICLE, updatedAt })).toEqual(updatedAt);
    const ld = articleNode(
      buildArticleJsonLd({ ...ARTICLE, updatedAt }, 'https://x/y'),
    );
    expect(ld.datePublished).toBe('2025-05-10T00:00:00.000Z');
    expect(ld.dateModified).toBe('2026-09-01T00:00:00.000Z');
  });

  it('updatedAt раньше date → остаётся date', () => {
    const updatedAt = new Date('2024-01-01T00:00:00.000Z');
    expect(lastModified({ ...ARTICLE, updatedAt })).toEqual(ARTICLE.date);
  });

  it('без updatedAt или с null → дата публикации', () => {
    expect(lastModified(ARTICLE)).toEqual(ARTICLE.date);
    expect(lastModified({ ...ARTICLE, updatedAt: null })).toEqual(ARTICLE.date);
    expect(
      articleNode(buildArticleJsonLd(ARTICLE, 'https://x/y')).dateModified,
    ).toBe('2025-05-10T00:00:00.000Z');
  });

  it('date строкой тоже работает', () => {
    expect(lastModified({ date: '2025-05-10T00:00:00.000Z' })).toEqual(
      ARTICLE.date,
    );
  });
});

describe('автор и путь статьи', () => {
  const ld = buildArticleJsonLd(
    ARTICLE,
    'https://schemehappens.ru/articles/a-b',
  );
  const json = JSON.stringify(ld);

  it('автор и издатель — один Person с @id визитки, как в index.html', () => {
    const html = readFileSync(
      join(__dirname, '../../webapp/index.html'),
      'utf8',
    );
    expect(html).toContain('"@id": "https://kotlarewski.gr/#person"');
    expect(json).toContain(
      '"author":{"@type":"Person","@id":"https://kotlarewski.gr/#person"',
    );
    expect(json).toContain(
      '"publisher":{"@id":"https://kotlarewski.gr/#person"}',
    );
    expect(json).toContain('https://t.me/SchemeHappens');
  });

  it('хлебные крошки: Главная → Статьи → статья', () => {
    const crumbs = (
      ld['@graph'][1] as { itemListElement: { name: string; item: string }[] }
    ).itemListElement;
    expect(crumbs.map((c) => c.item)).toEqual([
      'https://schemehappens.ru/',
      'https://schemehappens.ru/articles',
      'https://schemehappens.ru/articles/a-b',
    ]);
    expect(crumbs[2].name).toBe('Заголовок');
  });
});

describe('buildArticleByline', () => {
  it('автор со ссылкой на визитку и дата публикации', () => {
    const html = buildArticleByline(ARTICLE);
    expect(html).toContain(
      '<a href="https://kotlarewski.gr">Григорий Котляревский</a>',
    );
    expect(html).toContain('работает в подходе схема-терапия');
    expect(html).toContain('<time datetime="2025-05-10">10 мая 2025');
    expect(html).not.toContain('Обновлено');
  });

  it('правка в другой день → «Обновлено» с её датой; в тот же день — нет', () => {
    const later = {
      ...ARTICLE,
      updatedAt: new Date('2026-09-01T12:00:00.000Z'),
    };
    expect(buildArticleByline(later)).toContain(
      'Обновлено: <time datetime="2026-09-01">',
    );
    const same = {
      ...ARTICLE,
      updatedAt: new Date('2025-05-10T18:00:00.000Z'),
    };
    expect(buildArticleByline(same)).not.toContain('Обновлено');
  });
});

describe('buildArticleBody', () => {
  it('заголовок, лид, текст; <script> вырезан', () => {
    const html = buildArticleBody(ARTICLE);
    expect(html).toContain('<h1>Заголовок</h1>');
    expect(html).toContain('Автор — <a href="https://kotlarewski.gr">');
    expect(html).toContain('<p>Текст</p>');
    expect(html).not.toContain('alert(1)');
  });

  // Аудит 2026-11, S19: регэксп `<script…</script>` собирал тег обратно из
  // `<scr<script></script>ipt>` и не трогал on*/javascript:.
  it.each([
    '<scr<script></script>ipt src=//evil.js></script>',
    '<img src=x onerror=alert(1)>',
    '<a href="javascript:alert(1)">x</a>',
    '<script>alert(1)</script >',
  ])('обходной пейлоад %s не доезжает до ответа', (content) => {
    const html = buildArticleBody({ ...ARTICLE, content });
    expect(html).not.toMatch(/<script|onerror|javascript:/i);
  });
});

describe('buildArticlesListBody', () => {
  it('ссылка на статью и описание через тире', () => {
    expect(buildArticlesListBody([ARTICLE])).toBe(
      '<section><h1>Статьи о схема-терапии</h1><ul>' +
        '<li><a href="/articles/a-b">Заголовок</a> – Описание</li>' +
        '</ul></section>',
    );
  });

  it('экранирует < и & в названии и описании', () => {
    const html = buildArticlesListBody([
      { ...ARTICLE, title: 'КПТ & <схемы>', description: 'a < b & c' },
    ]);
    expect(html).toContain('КПТ &amp; &lt;схемы&gt;');
    expect(html).toContain('a &lt; b &amp; c');
    expect(html).not.toContain('<схемы>');
  });

  it('пустой список — заголовок и пустой ul', () => {
    expect(buildArticlesListBody([])).toBe(
      '<section><h1>Статьи о схема-терапии</h1><ul></ul></section>',
    );
  });
});

describe('injectSeo', () => {
  const BASE = `<head>
<title>old</title>
<meta name="description" content="old" />
<link rel="canonical" href="https://schemehappens.ru/" />
<meta property="og:url"         content="old" />
<meta property="og:title"       content="old" />
<meta property="og:description" content="old" />
<meta property="og:type"        content="website" />
<meta name="twitter:title"       content="old" />
<meta name="twitter:description" content="old" />
</head><body><div id="root"></div></body>`;

  it('заменяет каждый тег и тело, JSON-LD добавляет после #root', () => {
    const out = injectSeo(BASE, {
      title: 'T & "q"',
      description: 'D <d>',
      canonicalUrl: 'https://schemehappens.ru/articles/x',
      ogType: 'article',
      bodyHtml: '<p>тело $& </p>',
      jsonLd: { headline: '</script><b>' },
    });
    expect(out).toContain('<title>T &amp; &quot;q&quot;</title>');
    expect(out).toContain('<meta name="description" content="D &lt;d&gt;" />');
    expect(out).toContain(
      '<link rel="canonical" href="https://schemehappens.ru/articles/x" />',
    );
    expect(out).toContain(
      '<meta property="og:url" content="https://schemehappens.ru/articles/x" />',
    );
    expect(out).toContain(
      '<meta property="og:title" content="T &amp; &quot;q&quot;" />',
    );
    expect(out).toContain(
      '<meta property="og:description" content="D &lt;d&gt;" />',
    );
    expect(out).toContain('<meta property="og:type" content="article" />');
    expect(out).toContain(
      '<meta name="twitter:title" content="T &amp; &quot;q&quot;" />',
    );
    expect(out).toContain(
      '<meta name="twitter:description" content="D &lt;d&gt;" />',
    );
    expect(out).toContain(
      '<div id="root"><div class="seo-text"><p>тело $& </p></div></div>',
    );
    expect(out).toContain('<script type="application/ld+json">');
    expect(out).not.toContain('</script><b>');
    expect(out).not.toContain('old');
  });

  it('ogTitle отдельно от title; без jsonLd скрипта нет', () => {
    const out = injectSeo(BASE, {
      title: 'Т – Автор',
      ogTitle: 'Т',
      description: 'd',
      canonicalUrl: 'https://schemehappens.ru/articles',
      ogType: 'website',
      bodyHtml: '',
    });
    expect(out).toContain('<meta property="og:title" content="Т" />');
    expect(out).toContain('<meta name="twitter:title" content="Т" />');
    expect(out).not.toContain('ld+json');
  });

  // Карточка ссылки статьи на настоящем index.html (находка 2026-11-08):
  // og:* переписывались, а twitter:* оставались от сайта — X показывал
  // заголовок продукта, на визитке — карточку практики. Регэксп замены
  // обязан совпасть с форматом тегов в файле, поэтому сверка — по нему.
  describe('настоящий webapp/index.html', () => {
    const source = readFileSync(
      join(__dirname, '..', '..', 'webapp', 'index.html'),
      'utf8',
    );
    const page = {
      title: 'Статья – Автор',
      ogTitle: 'Статья',
      description: 'Лид статьи',
      canonicalUrl: 'https://schemehappens.ru/articles/x',
      ogType: 'article',
      bodyHtml: '',
    };
    const metaIn = (html: string, key: string) =>
      new RegExp(`<meta name="${key}"\\s+content="([^"]*)"`).exec(html)?.[1];

    it.each([
      ['продукт', source],
      ['визитка', practicePreviewHtml(source)],
    ])('%s: twitter:title и twitter:description — статьи', (_host, base) => {
      // Контрольный образец: теги в файле есть, иначе сверка пустая.
      expect(metaIn(base, 'twitter:title')).toBeTruthy();
      const out = injectSeo(base, page);
      expect(metaIn(out, 'twitter:title')).toBe('Статья');
      expect(metaIn(out, 'twitter:description')).toBe('Лид статьи');
    });

    it('тело статьи встаёт в #root на место экрана загрузки', () => {
      expect(source).toContain('<div id="root"><div id="boot">');
      const out = injectSeo(source, { ...page, bodyHtml: '<p>тело</p>' });
      expect(out).toContain('<div id="root"><div id="boot">');
      expect(out).toContain('<div class="seo-text"><p>тело</p></div></div>');
      expect(source).toMatch(/\.seo-text\s*\{\s*display:\s*none/);
    });
  });
});
