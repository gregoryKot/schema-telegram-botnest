// Правила гейта check-radius-scale.mjs (решение 3 в #1619): что считать чипом
// и что пока вне шкалы — с причиной у каждой строки.

// Исключения по пути: [причина, RegExp]. Пусто — визитка и админка приведены к шкале.
export const EXEMPT = [];

// Капсула — у кнопок-действий и чипов: селектор правила называет кнопку, чип, пилюлю или метку.
export const PILL_SELECTOR = /chip|pill|[-.]tags?\b|btn(?![a-z])/i;
// Кнопки, вкладки, пункты меню и чипы с другим именем класса.
export const PILL_ALLOW = new Set([
  '.lt-tab', // line-tabs.css: выбранная вкладка — пилюля
  '.lt-tab:focus-visible::after', // index.css: кольцо фокуса по форме вкладки
  '.sb-item', // index.css: пункт бокового меню
  '.sb-mode-switch .lt-strip', // index.css: подложка переключателя «Клиент / Терапевт»
  'input.sb-search', // index.css: поле поиска клиента в меню
  '.mobile-nav-item', // index.css: пункт нижнего меню
  '.topbar-sos', // index.css: «Мне плохо»
  '.cd-tracker', // client-diary.css: индекс трекера дня — чип, а не карточка
  '.mm2-n--need > .mm2-n-face', // modemap-paper.css: капсула отличает потребность от режима на карте
]);

// Инлайн-капсула: где форма — сама суть (класс-чип в стиле объекта не назвать).
export const INLINE_PILL_ALLOW = new Set([
  'webapp/src/components/modeMap/ShapePicker.tsx', // образец формы «капсула» узла карты
  'shared/src/therapy/conceptGraph/conceptChipStyle.ts', // пилюля-переключатель концепта
]);

export const MAX_PX = 28;
