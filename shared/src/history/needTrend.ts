// Направление потребности за неделю (лист «Динамика потребности»): неделя против прошлой, средние —
// только по дням с оценкой. Мало оценок для сравнения (порог — trendThreshold) — направления нет.
// Линию рисует общий sparkline.ts; числа — fmtIndex, как индекс дня на «Готово» и в истории.
import { fmtIndexDelta } from '../needs/indexDelta';
import { TREND_MIN_RATINGS, TREND_STEP } from './trendThreshold';

export type TrendDir = 'up' | 'down' | 'flat' | 'none';

export interface NeedTrend {
  dir: TrendDir;
  /** Подпись направления, как на листе: «↑ Растёт» / «↓ Падает» / «→ Стабильно». */
  label: string;
  /** Разница средних: неделя минус прошлая (без прошлой — новые дни недели минус ранние). */
  diff: number;
  /** «+2,7» / «−0,5» к прошлой неделе; в прошлой неделе нет оценок — null. */
  diffText: string | null;
  /** Среднее недели по дням с оценкой (сравнение недель). */
  weekAvg: number;
  /** «Сейчас» строки детства: до трёх самых новых дней недели с оценкой (как в main, ревью g2 r4). */
  recentAvg: number;
}

const LABEL: Record<TrendDir, string> = {
  up: '↑ Растёт',
  down: '↓ Падает',
  flat: '→ Стабильно',
  none: 'Мало оценок для тренда',
};

const avg = (xs: number[]): number => xs.reduce((s, v) => s + v, 0) / xs.length;

/**
 * `week`, `prevWeek` — оценки дней от нового к старому; 0 — день без оценки, в средние не идёт.
 * В неделе нет ни одной оценки — null: направления из пустоты не бывает.
 */
export function needTrend(
  week: number[],
  prevWeek: number[] = [],
): NeedTrend | null {
  const cur = week.filter((v) => v > 0);
  if (!cur.length) return null;
  const prev = prevWeek.filter((v) => v > 0);
  const weekAvg = avg(cur);
  const k = Math.min(3, cur.length);
  const recentAvg = avg(cur.slice(0, k));
  // С прошлой неделей — если в обеих хватает оценок; иначе новые против ранних внутри недели.
  const vsPrev = cur.length >= TREND_MIN_RATINGS && prev.length >= TREND_MIN_RATINGS;
  const inner = !vsPrev && cur.length >= 2 * TREND_MIN_RATINGS;
  const kk = Math.min(3, cur.length >> 1);
  const diff = vsPrev ? weekAvg - avg(prev) : inner ? avg(cur.slice(0, kk)) - avg(cur.slice(-kk)) : 0;
  const dir: TrendDir =
    !vsPrev && !inner ? 'none' : diff > TREND_STEP ? 'up' : diff < -TREND_STEP ? 'down' : 'flat';
  return {
    dir,
    label: LABEL[dir],
    diff,
    diffText: vsPrev ? fmtIndexDelta(diff) : null,
    weekAvg,
    recentAvg,
  };
}
