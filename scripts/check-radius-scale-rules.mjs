// Правила гейта check-radius-scale.mjs: где капсула законна и что вне шкалы — с причиной у каждой строки.
// Исключения по пути: [причина, RegExp]. Пусто — визитка и админка приведены к шкале.
export const EXEMPT = [];

// Капсула — у кнопок-действий и чипов: селектор правила называет кнопку, чип, пилюлю или метку.
export const PILL_SELECTOR = /chip|pill|[-.]tags?\b|btn(?![a-z])/i;
export const PILL_ALLOW = new Set([
  '.lt-tab', '.lt-tab:focus-visible::after', // вкладка-пилюля и кольцо фокуса по её форме
  '.sb-item', '.sb-account', '.sb-mode-switch .lt-strip', 'input.sb-search', // боковое меню: пункт, строка профиля, переключатель, поиск
  '.mobile-nav-item', '.topbar-sos', // пункт нижнего меню и «Мне плохо»
  '.cd-tracker', '.ds-link.sd-mode-link', '.tk-actions .tk-quick > .ds-link', // чип трекера дня; ссылки-действия видом кнопки
  '.jr-filter.lt-q', '.ss-tabs .ds-tab', '.st-pick-opt', '.settings-sidenav-item', '.settings-sidenav-item:focus-visible::after', // чип, вкладка, вариант, пункт меню с кольцом
  '.mm2-n--need > .mm2-n-face', ]); // .mm2: капсула отличает потребность от режима на карте

// Инлайн-капсула: где форма — сама суть (класс-чип в стиле объекта не назвать).
export const INLINE_PILL_ALLOW = new Set([
  'webapp/src/components/modeMap/ShapePicker.tsx', // образец формы «капсула» узла карты
  'shared/src/therapy/conceptGraph/conceptChipStyle.ts', ]); // пилюля-переключатель концепта

export const MAX_PX = 28;
