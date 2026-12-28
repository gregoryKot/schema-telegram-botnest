// Что взять вместо — подсказки check-style-book, собранные из самой Книги.
const tokens = (list) => list.map((x) => x.token ?? x).join(', ');

export function helpFor(book, category) {
  const help = {
    radius: () => `радиус мимо шкалы. Возьми 0, 50% или var(…) из: ${tokens(book.radii)}. ${book.radiiNote}`,
    shadow: () => `тень мимо трёх теней (${tokens(book.shadows)}). ${book.rings}`,
    spacing: () => `отступ мимо шкалы: 0, auto или ${tokens(book.spacing.tokens)}. ${book.spacing.note}`,
    width: () =>
      `своя ширина или перелом. max-width: ${tokens(book.widths)}. ${book.widthsNote} ` +
      `Переломы @media: ${book.breakpoints.map((b) => b.edge).join(', ')}.`,
    hue: () => `оттенок числом. ${book.guideColors.note}`,
    color: () =>
      'цвет вне палитры. Возьми токен из раздела «Цвета» Книги. Вычеркнуто → замена: ' +
      book.retiredColors.filter((r) => r.names).map((r) => `${r.from} → ${r.to}`).join('; ') + '.',
    ds: () => 'класс ds-… без правил в CSS. Возьми существующий класс из раздела «Элементы» Книги.',
  };
  return help[category]();
}
