// Размеры (мм, шрифты — пт) и краски печатного листа. Краски — числами: в PDF
// CSS-переменная не приходит, а тёмная тема на бумаге не нужна.
export type Rgb = readonly [number, number, number];

export const INK: Rgb = [31, 27, 23];
export const SOFT: Rgb = [92, 84, 76];
/** Подсказки: светлее на обычном принтере не читается. */
export const HINT_INK: Rgb = [107, 98, 88];
export const FAINT: Rgb = [128, 119, 108];
export const ACCENT: Rgb = [138, 58, 43];
export const LINE: Rgb = [200, 194, 182];
export const WHITE: Rgb = [255, 254, 251];
export const CREAM: Rgb = [246, 241, 234];

export const M = 17;
export const FOOT = 13;
/** Низ рабочего поля: чёрная линия стоит на этой высоте от нижнего края. */
export const BOTTOM = 20;
export const PT = 25.4 / 72;
/** Межстрочный интервал в долях кегля. */
export const LEAD = 1.36;
export const lineH = (size: number) => size * PT * LEAD;

export const FONT = { serif: 'Literata', text: 'Manrope' } as const;
export type Face = 'serif' | 'text' | 'medium' | 'bold';
