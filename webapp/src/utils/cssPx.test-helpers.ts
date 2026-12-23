// Кегли в CSS заданы в rem (системное увеличение шрифта, WCAG 1.4.4), а тесты раскладки считают в px
// при обычном корне 16px — этот перевод возвращает им px.
export const toPx = (css: string): string =>
  css.replace(/(?<![\w.-])(\d*\.?\d+)rem\b/g, (_, v: string) => `${Math.round(Number(v) * 16000) / 1000}px`);
