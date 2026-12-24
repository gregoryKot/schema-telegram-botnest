import { CAUSE_LABELS, type TheirsCause } from '../utils/client-error-side';

// Строки блока «Поломки на клиенте» /stats про чью сторону (client-error-side.ts).
export interface ClientErrorSideCounts {
  oursDay: number;
  oursWeek: number;
  /** Наши без причины в тексте: клиент не передал ошибку в отчёт. */
  unknownWeek: number;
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
    ...unknownLine(m),
    theirsTotal > 0
      ? `Не на нашей стороне (личку не будят): ${theirsTotal} за неделю — ` +
        theirs.map((r) => `${CAUSE_LABELS[r.c]} — ${r.n}`).join(', ') +
        '.'
      : 'Не на нашей стороне (личку не будят): 0 за неделю.',
  ];
}

// Доля «причина не указана»: такой отчёт будит владельца, даже если у
// пользователя просто пропала сеть, — число должно стремиться к нулю.
function unknownLine(m: ClientErrorSideCounts): string[] {
  if (m.oursWeek === 0 || m.unknownWeek === 0) return [];
  const pct = Math.round((m.unknownWeek / m.oursWeek) * 100);
  return [
    `Из них ${CAUSE_LABELS.unknown}: ${m.unknownWeek} (${pct}%) — ` +
      'сайт не сказал, сеть это или поломка.',
  ];
}
