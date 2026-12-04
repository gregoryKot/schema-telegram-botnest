import { CANONICAL_HOST } from '../infra/canonical-host';
import { SPA_ROOT, seoRoot } from '../infra/spa-root';

export const SITE_URL = `https://${CANONICAL_HOST}`;

type DateLike = Date | string;

/** Поля, по которым считается дата последнего изменения. */
export interface Dated {
  date: DateLike;
  updatedAt?: Date | null;
}

export interface SeoArticle extends Dated {
  slug: string;
  title: string;
  description: string;
  content: string;
}

/** Элемент списка, как его отдаёт `ArticlesService.list()`. */
export interface SeoArticleListItem extends Dated {
  slug: string;
  title: string;
  description: string;
}

export function esc(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Более поздняя из дат: публикации и последней правки. Поисковикам и
 * нейросетям нужна честная дата обновления; без `updatedAt` (старые
 * фикстуры, неполная выборка) — дата публикации.
 */
export function lastModified(article: Dated): Date {
  const published = new Date(article.date);
  const updated = article.updatedAt ? new Date(article.updatedAt) : null;
  return updated && updated.getTime() > published.getTime()
    ? updated
    : published;
}

export function buildArticlesListBody(articles: SeoArticleListItem[]): string {
  const items = articles
    .map(
      (a) =>
        `<li><a href="/articles/${esc(a.slug)}">${esc(a.title)}</a> – ` +
        `${esc(a.description)}</li>`,
    )
    .join('');
  return `<section><h1>Статьи о схема-терапии</h1><ul>${items}</ul></section>`;
}

export interface SeoPage {
  title: string;
  /** og:title; по умолчанию равен title. */
  ogTitle?: string;
  description: string;
  canonicalUrl: string;
  ogType: string;
  bodyHtml: string;
  jsonLd?: object;
}

/** Подставляет SEO-теги и текст страницы в собранный index.html. */
export function injectSeo(baseHtml: string, page: SeoPage): string {
  const url = esc(page.canonicalUrl);
  const desc = esc(page.description);
  const cardTitle = esc(page.ogTitle ?? page.title);
  // twitter:* читают X и площадки помимо og:* (Telegram и VK берут og:*):
  // без этих строк превью статьи там показывало заголовок сайта или визитки.
  const metas: [attr: string, key: string, value: string][] = [
    ['name', 'description', desc],
    ['property', 'og:url', url],
    ['property', 'og:title', cardTitle],
    ['property', 'og:description', desc],
    ['property', 'og:type', esc(page.ogType)],
    ['name', 'twitter:title', cardTitle],
    ['name', 'twitter:description', desc],
  ];
  // `<` в JSON экранируется, чтобы текст вроде "</script>" не закрыл тег.
  const jsonLdTag = page.jsonLd
    ? `<script type="application/ld+json">${JSON.stringify(page.jsonLd).replace(/</g, '\\u003c')}</script>`
    : '';
  return metas
    .reduce(
      (out, [attr, key, value]) =>
        out.replace(
          new RegExp(`<meta ${attr}="${key}"\\s+content="[^"]*"\\s*/?>`),
          () => `<meta ${attr}="${key}" content="${value}" />`,
        ),
      baseHtml,
    )
    .replace(
      /<title>[\s\S]*?<\/title>/,
      () => `<title>${esc(page.title)}</title>`,
    )
    .replace(
      /<link rel="canonical" href="[^"]*"\s*\/?>/,
      () => `<link rel="canonical" href="${url}" />`,
    )
    .replace(SPA_ROOT, seoRoot(page.bodyHtml, jsonLdTag));
}
