import type { GuideArticleKind } from '../../../../../shared/src/schemaTherapy/guide/address/addressFormat';
import type { Tr } from '../../../../../shared/src/schemaTherapy/guide/types';
import type { Guide } from '../../../../../shared/src/therapy/conceptGraph/guideLoader';
import { planItemAddress } from '../../../../../shared/src/therapy/plan/planAddress';
import type { PlanItem } from '../../../../../shared/src/therapy/plan/planItem';

/** Ссылка «Из справочника» у пункта плана. */
export interface PlanSourceLink {
  /** «Уязвимый Ребёнок · Через понимание»; раздела нет — заголовок пути по адресу, а у неизвестного пути — «Раздел справочника». */
  title: string;
  /** Адрес не находит раздел: ссылки нет, пометка «раздел изменился»; текст пункта — сохранённый. */
  changed: boolean;
  /** Статья, которую открывает ссылка; null — открыть нечем. */
  open: { kind: GuideArticleKind; id: string } | null;
}

/**
 * Откуда пункт плана — по адресу раздела (resolveAddress, как блок «Из справочника» у отметок).
 * null — пункт свой либо тексты справочника ещё не приехали.
 */
export function planSourceLink(guide: Guide | null | undefined, tr: Tr, item: Pick<PlanItem, 'sourceAddress' | 'source'>): PlanSourceLink | null {
  const address = planItemAddress(item);
  if (!guide || !address) return null;
  const found = guide.resolveAddress(address, tr);
  if (found) {
    return { title: `${found.articleTitle} · ${found.sectionTitle}`, changed: false, open: { kind: found.kind, id: found.articleId } };
  }
  const p = guide.parseAddress(address);
  const known = p ? guide.sectionTitle(p.kind, p.path) : ''; // неизвестный путь возвращается как есть — не показываем
  return { title: p && known !== p.path ? known : 'Раздел справочника', changed: true, open: null };
}
