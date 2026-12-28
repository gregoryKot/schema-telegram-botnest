// Размеры (мм, шрифты — пт) и краски печатного листа. Краски — числами: CSS-переменная в PDF
// не приходит; это светлые токены index.css, совпадение сторожит theme.test.ts.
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

export const M = 17;
export const FOOT = 13;
/** Низ рабочего поля: чёрная линия стоит на этой высоте от нижнего края. */
export const BOTTOM = 20;
export const PT = 25.4 / 72;
/** Межстрочный интервал в долях кегля. */
export const LEAD = 1.36;
export const lineH = (size: number) => size * PT * LEAD;

export const FONT = { serif: 'Geologica', text: 'Onest' } as const;
/** Ответ человека — один кегль на всех листах. */
export const ANSWER = { size: 10.5, color: INK } as const;
/** Ответ длиннее стольких строк начинается на этой же странице и продолжается на следующей. */
export const LONG = 14;
/** Меньше места длинный ответ на странице не начинает, мм. */
export const LONG_MIN = 60;
export type Face = 'serif' | 'text' | 'medium' | 'bold';
