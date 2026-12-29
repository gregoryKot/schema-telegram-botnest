/**
 * Адреса разделов «Справочника» (#1484): перечисление, разбор, поиск текста
 * раздела, реестр переименований и таблица смыслов. Адреса выводит обход
 * статей (addressArticles.ts); сторож — address.test.ts.
 */
import type { Tr } from '../types';
import { formatAddress, type GuideArticleKind } from './addressFormat';
import { guideAddressArticles } from './addressArticles';
import { SECTION_TITLES } from './addressTitles';

export {
  GUIDE_ARTICLE_KINDS,
  formatAddress,
  parseAddress,
} from './addressFormat';
export type { GuideAddressParts, GuideArticleKind } from './addressFormat';
export { GUIDE_ADDRESS_RENAMES, normalizeAddress } from './addressRenames';
export { GUIDE_ADDRESS_TARGETS, addressTarget } from './addressTargets';
export type {
  GuideAddressTarget,
  GuideAddressTargetRule,
} from './addressTargets';
export { guideAddressArticles } from './addressArticles';
export { createAddressResolver, resolveAddress } from './addressResolve';
export type { ResolvedGuideAddress } from './addressResolve';
export { MORE_TECHNIQUES_TITLE } from './addressTitles';
export type { GuideAddressArticle } from './addressArticles';

/** Форма «вы» — когда форма читателя не важна (адрес от неё не зависит). */
const vyTr: Tr = (_ty, vy) => vy;

/** Все адреса справочника (или одного вида статьи), в порядке статей и полей. */
export function listAddresses(kind?: GuideArticleKind): string[] {
  return guideAddressArticles(vyTr, kind).flatMap((a) =>
    [...a.sections.keys()].map((path) =>
      formatAddress({ kind: a.kind, articleId: a.id, path }),
    ),
  );
}

/** Заголовок раздела, как на листе; неизвестный путь — общее название, не имя поля. */
export function sectionTitle(kind: GuideArticleKind, path: string): string {
  return SECTION_TITLES[kind][path] ?? 'Раздел справочника';
}
