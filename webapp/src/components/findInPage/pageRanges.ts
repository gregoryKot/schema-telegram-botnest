// Совпадения запроса в тексте листа или статьи — DOM Range поверх текстовых узлов, без правки разметки
// (React владеет узлами). Слова — тем же движком, что подсветка выдачи (shared/src/search/highlight.ts).
import { scrollIntoViewSafe } from '../../../../shared/src/utils/scrollIntoView';
import { findRanges, type HitRange } from '../../../../shared/src/search/highlight';

/** Где искать: лист (диалог, лист схем, экран упражнения) или колонка статьи. */
export const FIND_TARGETS = '[role="dialog"], .ss-sheet, .ex2-screen, .art-page--read';

const SKIP = 'script, style, input, textarea, [aria-hidden="true"], .find-bar';

/** Новый лист после запроса: последний в DOM из тех, что не лежат внутри другого нового. */
export function newTarget(before: Set<Element>): Element | null {
  const fresh = [...document.querySelectorAll(FIND_TARGETS)].filter((el) => !before.has(el));
  const outer = fresh.filter((el) => !fresh.some((other) => other !== el && other.contains(el)));
  return outer[outer.length - 1] ?? null;
}

const hiddenFor = (el: Element) => el.closest('[hidden]:not([hidden="until-found"])');

/** Совпадения в порядке текста: фраза целиком, если она есть хоть где-то, иначе слова запроса. */
export function pageRanges(root: Element, query: string): Range[] {
  const nodes: Text[] = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const parent = n.parentElement;
    if (parent && !parent.closest(SKIP) && !hiddenFor(parent) && n.textContent?.trim()) nodes.push(n as Text);
  }
  const found = nodes.map((node) => ({ node, ...findRanges(node.data, query) }));
  const usePhrase = found.some((f) => f.phrase.length > 0);
  return found.flatMap(({ node, phrase, words }) => (usePhrase ? phrase : words).map(([from, to]: HitRange) => {
    const range = document.createRange();
    range.setStart(node, from);
    range.setEnd(node, to);
    return range;
  }));
}

/** Свёрнутые разделы листа («Подробнее»): текста в DOM нет, пока не раскрыты. Вернёт, было ли что раскрыть. */
export function expandFolds(root: Element): boolean {
  const closed = [...root.querySelectorAll<HTMLElement>('.ds-fold-btn[aria-expanded="false"]')];
  closed.forEach((btn) => btn.click());
  return closed.length > 0;
}

/** Совпадение в скрытой вкладке (hidden="until-found") — вкладка открывается, как при поиске браузера. */
export function revealRange(range: Range): void {
  const el = range.startContainer.parentElement;
  const tab = el?.closest('[hidden="until-found"]');
  if (tab) tab.dispatchEvent(new Event('beforematch'));
}

export function scrollToRange(range: Range): void {
  scrollIntoViewSafe(range.startContainer.parentElement, { block: 'center' });
}
