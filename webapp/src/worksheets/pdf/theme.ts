// Размеры (мм, шрифты — пт) и краски печатного листа. Краски — числами: в PDF CSS-переменная
// не приходит, а тёмная тема на бумаге не нужна. Значения — светлые токены index.css,
// совпадение сторожит theme.test.ts.
import type { NeedId } from '../../../../shared/src/needs/types';

export type Rgb = readonly [number, number, number];

export const INK: Rgb = [23, 22, 28]; // --text
export const SOFT: Rgb = [63, 60, 75]; // --text-sub
/** Подсказки: светлее на обычном принтере не читается. */
export const HINT_INK: Rgb = [94, 91, 107]; // --text-muted
/** Тонкие метки под ручку: черта даты, квадратик, прочерк. */
export const FAINT: Rgb = [143, 138, 163]; // --line-control
export const LINE: Rgb = [195, 190, 214]; // --line-hover
export const ACCENT: Rgb = [91, 61, 245]; // --accent
export const CORAL: Rgb = [255, 122, 89]; // --art-coral
export const WHITE: Rgb = [255, 255, 255]; // --bg

/** Пять потребностей на колесе — --need-1…5. */
export const NEED_INK: Record<NeedId, Rgb> = {
  attachment: [220, 81, 46],
  autonomy: [168, 111, 0],
  expression: [42, 111, 219],
  play: [180, 61, 180],
  limits: [15, 138, 109],
};

export const M = 17;
export const FOOT = 13;
/** Низ рабочего поля: чёрная линия стоит на этой высоте от нижнего края. */
export const BOTTOM = 20;
export const PT = 25.4 / 72;
/** Межстрочный интервал в долях кегля. */
export const LEAD = 1.36;
export const lineH = (size: number) => size * PT * LEAD;

export const FONT = { serif: 'Geologica', text: 'Onest' } as const;
export type Face = 'serif' | 'text' | 'medium' | 'bold';
