// «Обзор»: крупный пункт плана берёт роль page, длинный — section, чтобы не обрываться. Стили — client-overview.css.
const MID_PLAN = 28;
const LONG_PLAN = 70;
export const planSize = (text: string) => (text.length > LONG_PLAN ? ' is-long' : text.length > MID_PLAN ? ' is-mid' : '');
