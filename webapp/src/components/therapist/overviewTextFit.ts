// «Обзор»: какому пункту плана нужен кегль мельче, чтобы не обрываться. Стили — client-overview.css (is-long).
const LONG_PLAN = 70;
/** Длинному пункту плана — кегль меньше: крупным он обрывается на полуслове. */
export const isLongPlan = (text: string) => text.length > LONG_PLAN;
