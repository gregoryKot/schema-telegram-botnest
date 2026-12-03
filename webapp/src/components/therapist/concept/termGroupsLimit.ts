import type { TermGroup } from '../clientOverviewModel';

/** Не больше `limit` названий суммарно, в порядке групп; опустевшая группа выпадает, `hidden` — сколько скрыто. */
export function limitTermGroups(groups: TermGroup[], limit?: number): { groups: TermGroup[]; hidden: number } {
  const total = groups.reduce((n, g) => n + g.items.length, 0);
  if (limit === undefined || total <= limit) return { groups, hidden: 0 };
  const out: TermGroup[] = [];
  let left = limit;
  for (const g of groups) {
    if (left <= 0) break;
    const items = g.items.slice(0, left);
    out.push({ ...g, items });
    left -= items.length;
  }
  return { groups: out, hidden: total - limit };
}
