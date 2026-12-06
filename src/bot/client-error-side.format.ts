import { CAUSE_LABELS, type TheirsCause } from '../api/client-error-side';

// Строки блока «Поломки на клиенте» /stats про чью сторону (client-error-side.ts).
export interface ClientErrorSideCounts {
  oursDay: number;
  oursWeek: number;
  theirsWeek: Record<TheirsCause, number>;
}

// Чья сторона: «наша» приходит сводкой в личку, «не наша» только считается.
export function sideLines(m: ClientErrorSideCounts): string[] {
  const theirs = (Object.keys(m.theirsWeek) as TheirsCause[])
    .map((c) => ({ c, n: m.theirsWeek[c] }))
    .filter((r) => r.n > 0)
    .sort((a, b) => b.n - a.n);
  const theirsTotal = theirs.reduce((s, r) => s + r.n, 0);
  return [
    `На нашей стороне (сводка в личку раз в час): ${m.oursDay} за сутки, ` +
      `${m.oursWeek} за неделю.`,
    theirsTotal > 0
      ? `Не на нашей стороне (личку не будят): ${theirsTotal} за неделю — ` +
        theirs.map((r) => `${CAUSE_LABELS[r.c]} — ${r.n}`).join(', ') +
        '.'
      : 'Не на нашей стороне (личку не будят): 0 за неделю.',
  ];
}
