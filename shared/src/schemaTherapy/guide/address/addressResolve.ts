// Поиск раздела справочника по адресу: поадресный и искателем на много адресов.
import type { Tr } from '../types';
import { parseAddress, type GuideArticleKind } from './addressFormat';
import {
  guideAddressArticles,
  type GuideAddressArticle,
} from './addressArticles';
import { SECTION_TITLES } from './addressTitles';
import { normalizeAddress } from './addressRenames';

const vyTr: Tr = (_ty, vy) => vy;

export interface ResolvedGuideAddress {
  /** Адрес после реестра переименований. */
  address: string;
  kind: GuideArticleKind;
  articleId: string;
  articleTitle: string;
  sectionTitle: string;
  text: string;
}

/**
 * Поиск разделов в одной форме обращения: статьи вида собираются один раз на
 * искатель, а не на каждый адрес — обход многих адресов идёт через него.
 */
export function createAddressResolver(
  tr: Tr = vyTr,
): (address: string) => ResolvedGuideAddress | null {
  const byKind = new Map<GuideArticleKind, Map<string, GuideAddressArticle>>();
  const articlesOf = (kind: GuideArticleKind) => {
    let articles = byKind.get(kind);
    if (!articles) {
      articles = new Map(guideAddressArticles(tr, kind).map((a) => [a.id, a]));
      byKind.set(kind, articles);
    }
    return articles;
  };
  return (address) => {
    const normalized = normalizeAddress(address);
    const parts = parseAddress(normalized);
    if (!parts) return null;
    const article = articlesOf(parts.kind).get(parts.articleId);
    const text = article?.sections.get(parts.path);
    if (!article || !text) return null;
    return {
      address: normalized,
      kind: parts.kind,
      articleId: article.id,
      articleTitle: article.title,
      sectionTitle:
        SECTION_TITLES[parts.kind][parts.path] ?? 'Раздел справочника',
      text,
    };
  };
}

/** Раздел по адресу (старый адрес проводится через реестр); null — раздела нет или он пуст. */
export function resolveAddress(
  address: string,
  tr: Tr = vyTr,
): ResolvedGuideAddress | null {
  return createAddressResolver(tr)(address);
}
