// Данные статей — одни на продуктовые страницы (ArticlesPage.tsx) и страницы визитки (landing/PlaqueArticles.tsx):
// загрузка списка и статьи (404 ≠ сбой), заголовок вкладки, диаграмма в середине текста (санитайз — ArticleBody.tsx).
import { useCallback, useEffect } from 'react';
import { api, ApiError } from '../api';
import type { Article, ArticleSummary } from '../api';
import { useAsyncData } from '../hooks/useAsyncData';
import { siteTitleSuffix } from '../utils/domainChrome';
import { DIAGRAMS } from './articleDiagrams';

export const LIST_LEDE = 'Объясняю, как работают схемы, режимы и паттерны – простым языком.';
export const LIST_BOOK = { label: 'Хотите разобраться глубже?', text: 'Первая встреча – 15 минут, бесплатно. Расскажете о запросе, я расскажу о подходе.' };
export const ARTICLE_BOOK = { label: 'Разобраться на практике', text: 'Первая встреча – 15 минут, бесплатно. Обсудим ваш запрос, и я расскажу, как схема-терапия работает в вашем случае.' };
export const LIST_FAILED = 'Не удалось загрузить статьи. Проверьте соединение.';
export const ARTICLE_FAILED = 'Не удалось загрузить статью. Проверьте соединение.';

/** Сбой ≠ пусто: обрыв сети поднимает `failed`, а не рисует читателю пустой список («статей нет»). */
export function useArticleList() {
  const fetcher = useCallback(() => api.listArticles(), []);
  const res = useAsyncData<ArticleSummary[] | null>(fetcher, null);
  useEffect(() => {
    document.title = `Статьи о схема-терапии | ${siteTitleSuffix()}`;
  }, []);
  return res;
}

/**
 * undefined — грузится (resetKey=slug возвращает сюда при переходе между статьями), null — настоящий 404 сервера.
 * Любой другой отказ (сеть, 5xx) уходит в `failed`: `.catch(() => null)` когда-то рисовал «404» на живой статье.
 * Ветвление по ApiError.status, не по тексту message.
 */
export function useArticle(slug: string | undefined) {
  const fetcher = useCallback(
    (): Promise<Article | null | undefined> =>
      slug
        ? api.getArticle(slug).catch((err: unknown) => {
            if (err instanceof ApiError && err.status === 404) return null;
            throw err;
          })
        : Promise.resolve(undefined),
    [slug],
  );
  const res = useAsyncData<Article | null | undefined>(fetcher, undefined, slug);
  const article = res.data;
  useEffect(() => {
    if (article) document.title = `${article.title} | ${siteTitleSuffix()}`;
  }, [article]);
  return res;
}

/**
 * Диаграмма лежит в своём поле (не в правимом тексте), чтобы не теряться при правке статьи; на выводе
 * встаёт у границы абзаца, ближайшей к середине текста, а не прямо под шапкой.
 */
export function withDiagram(article: Article): string {
  const diagram = article.diagramKey ? DIAGRAMS[article.diagramKey] : undefined;
  const content = article.content;
  if (!diagram) return content;
  const marker = '</p>';
  const ends: number[] = [];
  for (let i = content.indexOf(marker); i !== -1; i = content.indexOf(marker, i + 1)) {
    ends.push(i + marker.length);
  }
  if (ends.length === 0) return diagram + content;
  const target = content.length / 2;
  const cut = ends.reduce((best, p) => (Math.abs(p - target) < Math.abs(best - target) ? p : best), ends[0]);
  return content.slice(0, cut) + diagram + content.slice(cut);
}
