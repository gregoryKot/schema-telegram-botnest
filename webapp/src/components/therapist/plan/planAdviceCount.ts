import { parseAddress } from '../../../../../shared/src/schemaTherapy/guide/address/addressFormat';
import { planItemAddress } from '../../../../../shared/src/therapy/plan/planAddress';
import type { PlanItem } from '../../../../../shared/src/therapy/plan/planItem';

/** Сколько пунктов плана взято из записи справочника (вид + id): по адресу пункта, любой раздел записи. */
export function planAdviceCount(items: readonly Pick<PlanItem, 'sourceAddress' | 'source'>[], kind: string, id: string): number {
  return items.filter((item) => {
    const address = planItemAddress(item);
    const parts = address ? parseAddress(address) : null;
    return parts?.kind === kind && parts.articleId === id;
  }).length;
}
