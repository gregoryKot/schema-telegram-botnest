// «Обзор»: каким строкам нужен кегль мельче, чтобы не рваться и не обрываться. Стили — client-overview.css (is-long).
const LONG_PLAN = 40;
const LONG_WORD = 14;
/** Длинному пункту плана — кегль меньше: крупным он обрывается на полуслове. */
export const isLongPlan = (text: string) => text.length > LONG_PLAN;
/** «Требовательный» шире трети телефона: подпись режима набирается мельче, слово не рвётся. */
export const hasLongWord = (name: string) => name.split(/[\s-]+/).some((w) => w.length >= LONG_WORD);
