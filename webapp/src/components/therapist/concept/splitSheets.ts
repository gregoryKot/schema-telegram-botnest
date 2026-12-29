import type { ModeSheet } from './conceptBlankModel';

/** Видно сразу `max` режимов по порядку групп, остальные — под «Ещё N». */
export function splitSheets(sheets: ModeSheet[], max: number): { head: ModeSheet[]; rest: ModeSheet[]; hidden: number } {
  const head: ModeSheet[] = [];
  const rest: ModeSheet[] = [];
  let left = max;
  for (const s of sheets) {
    const take = Math.max(left, 0);
    if (take > 0 && s.items.length > 0) head.push({ ...s, items: s.items.slice(0, take) });
    if (s.items.length > take) rest.push({ ...s, items: s.items.slice(take) });
    left -= s.items.length;
  }
  return { head, rest, hidden: rest.reduce((n, s) => n + s.items.length, 0) };
}
