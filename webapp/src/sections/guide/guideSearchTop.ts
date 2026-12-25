import type { ReferenceGroup } from './guideReferenceModel';

/** Сколько листов выдачи видно сразу; остальное — под «Ещё». */
export const SEARCH_SHOWN = 5;

/** Первые `count` листов выдачи и сколько осталось под «Ещё». */
export function topOfSearch(groups: ReferenceGroup[], count = SEARCH_SHOWN): { groups: ReferenceGroup[]; rest: number } {
  let left = count;
  const top = groups.flatMap((group) => {
    const items = group.items.slice(0, left);
    left -= items.length;
    return items.length > 0 ? [{ ...group, items }] : [];
  });
  const size = (list: ReferenceGroup[]) => list.reduce((sum, g) => sum + g.items.length, 0);
  return { groups: top, rest: size(groups) - size(top) };
}
