// Набор цветов листов «Справочника» — одно место. Светлота и насыщенность у каждого имени свои: при общих
// жёлтый снова читается бежевым. Формулу из этих чисел собирает paper.css (--sheet, --sheet-hover).
// Отдельно от paperHue.ts: тот в главном чанке, а листы красит только «Справочник».
import { PAPER_HUE, type PaperHue } from './paperHue';

/** Имя оттенка → [светлота, насыщенность] листа oklch (насыщенность — в пределах sRGB). */
export const PAPER_SHEET: Record<
  keyof typeof PAPER_HUE,
  readonly [l: number, c: number]
> = {
  rose: [0.912, 0.047],
  clay: [0.94, 0.031],
  peach: [0.93, 0.04],
  sand: [0.935, 0.045],
  straw: [0.953, 0.059],
  olive: [0.95, 0.05],
  fern: [0.945, 0.047],
  sage: [0.94, 0.04],
  moss: [0.94, 0.04],
  mint: [0.937, 0.037],
  teal: [0.932, 0.036],
  lagoon: [0.928, 0.036],
  sky: [0.905, 0.045],
  iris: [0.915, 0.04],
  lilac: [0.93, 0.036],
  plum: [0.92, 0.04],
  mauve: [0.92, 0.038],
  berry: [0.92, 0.038],
};

const BY_HUE = new Map<number, readonly [number, number]>(
  (Object.keys(PAPER_HUE) as (keyof typeof PAPER_HUE)[]).map((name) => [
    PAPER_HUE[name],
    PAPER_SHEET[name],
  ]),
);

/** Переменные листа для style: оттенок и его числа из набора. Единственный способ дать листу «Справочника» цвет. */
export function sheetVars(
  hue: PaperHue,
): Record<'--h' | '--sheet-l' | '--sheet-c', number> {
  const [l, c] = BY_HUE.get(hue) as readonly [number, number];
  return { '--h': hue, '--sheet-l': l, '--sheet-c': c };
}
