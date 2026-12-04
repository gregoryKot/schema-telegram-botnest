import { sanitizeArticleHtml } from './article-html-sanitize';
import {
  ARTICLE_BYLINE,
  AUTHOR_FULL_NAME,
  AUTHOR_ID,
  AUTHOR_SAME_AS,
  AUTHOR_URL,
} from './article-author';
import {
  type Dated,
  type SeoArticle,
  SITE_URL,
  esc,
  lastModified,
} from './article-seo.render';

// Страница статьи для робота: разметка (JSON-LD) и текст в #root. Общие
// куски SEO-страниц (метатеги, экранирование, даты) — article-seo.render.ts.

/** Разметка статьи: Article, автор по @id визитки (одна сущность с узлом
 *  Person в index.html) и путь Главная → Статьи → статья. На хосте-алиасе
 *  ArticleSeoMiddleware меняет SITE_URL на хост визитки — @id автора не задет. */
export function buildArticleJsonLd(article: SeoArticle, url: string) {
  const author = {
    '@type': 'Person',
    '@id': AUTHOR_ID,
    name: AUTHOR_FULL_NAME,
    url: AUTHOR_URL,
    sameAs: [...AUTHOR_SAME_AS],
  };
  const crumbs: [string, string][] = [
    ['Главная', `${SITE_URL}/`],
    ['Статьи', `${SITE_URL}/articles`],
    [article.title, url],
  ];
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Article',
        '@id': `${url}#article`,
        headline: article.title,
        description: article.description,
        datePublished: new Date(article.date).toISOString(),
        dateModified: lastModified(article).toISOString(),
        author,
        publisher: { '@id': AUTHOR_ID },
        isPartOf: {
          '@type': 'WebSite',
          '@id': `${SITE_URL}/#website`,
          url: SITE_URL,
        },
        mainEntityOfPage: { '@type': 'WebPage', '@id': url },
        inLanguage: 'ru',
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: crumbs.map(([name, item], i) => ({
          '@type': 'ListItem',
          position: i + 1,
          name,
          item,
        })),
      },
    ],
  };
}

const ruDay = (d: Date): string =>
  d.toLocaleDateString('ru-RU', {
    timeZone: 'UTC',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

const timeTag = (d: Date): string =>
  `<time datetime="${d.toISOString().slice(0, 10)}">${ruDay(d)}</time>`;

/** Строка автора и дат: «Обновлено» — только если правка в другой день. */
export function buildArticleByline(article: Dated): string {
  const published = new Date(article.date);
  const updated = lastModified(article);
  const sameDay =
    published.toISOString().slice(0, 10) === updated.toISOString().slice(0, 10);
  const b = ARTICLE_BYLINE;
  return (
    `<p>${esc(b.lead)}<a href="${AUTHOR_URL}">${esc(b.name)}</a>${esc(b.note)}.</p>` +
    `<p>Опубликовано: ${timeTag(published)}` +
    (sameDay ? '' : `. Обновлено: ${timeTag(updated)}`) +
    `</p>`
  );
}

/**
 * Текст для краулера: заголовок, лид и тело статьи. Тело — через тот же
 * allowlist, что DOMPurify на клиенте (article-html-sanitize.ts, аудит 2026-11
 * S19): контент пишет админ, но ответ отдаётся с нашего домена всем.
 */
export function buildArticleBody(article: SeoArticle): string {
  return (
    `<article>` +
    `<h1>${esc(article.title)}</h1>` +
    `<p>${esc(article.description)}</p>` +
    buildArticleByline(article) +
    sanitizeArticleHtml(article.content) +
    `</article>`
  );
}
