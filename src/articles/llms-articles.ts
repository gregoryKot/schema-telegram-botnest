// Разделы статей в llms.txt — из сида при отдаче: новая статья попадает к ИИ-поиску без ручной правки файла.
// В файле сборки на их месте строка LLMS_ARTICLES_MARKER; СДВГ — статьи из ARTICLE_SEED_ADHD.
import type { ArticleSeed } from './article-seed.type';
import { ARTICLE_SEED } from './articles.seed';
import { ARTICLE_SEED_ADHD } from './articles.seed.2026-12-adhd';

export const LLMS_ARTICLES_MARKER = '{{ARTICLES}}';

const SITE = 'https://schemehappens.ru';

function links(articles: ArticleSeed[]): string {
  return [...articles]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((a) => `- [${a.title}](${SITE}/articles/${a.slug})`)
    .join('\n');
}

export function llmsArticlesSection(
  seed: ArticleSeed[] = ARTICLE_SEED,
): string {
  const adhdSlugs = new Set(ARTICLE_SEED_ADHD.map((a) => a.slug));
  const adhd = seed.filter((a) => adhdSlugs.has(a.slug));
  const schema = seed.filter((a) => !adhdSlugs.has(a.slug));
  const sections = [
    `## Статьи о схема-терапии\n\n` +
      `Список статей — <${SITE}/articles>, полная карта с датами правок — <${SITE}/sitemap.xml>. ` +
      `Каждая статья отвечает на один вопрос, ответ стоит в первом абзаце раздела.\n\n` +
      links(schema),
  ];
  if (adhd.length)
    sections.push(`## Статьи о СДВГ у взрослых\n\n${links(adhd)}`);
  return sections.join('\n\n');
}

/** Строка-маркер → разделы статей; без маркера (и без файла) текст не меняется. */
export function withLlmsArticles<T extends string | null>(text: T): T {
  return text?.replace(LLMS_ARTICLES_MARKER, () => llmsArticlesSection()) as T;
}
