// Тексты и типы вкладки «Концептуализация»: панель листа схемы (ConceptGraphToolbar) и сверка с YSQ.
// Отдельно от компонентов — ради react-refresh.
interface Action { busy: boolean; failed: boolean }

/** Действия листа схемы случая (ConceptGraphToolbar): картинка и перенос на холст. */
export interface GraphActions {
  image: Action & { download: () => void };
  canvas?: Action & { open: () => void };
}

// Пояснение к «Открыть на холсте» — в подсказке кнопки.
export const CANVAS_HINT = 'Новая графическая карта из этой схемы: можно двигать фигуры, дописывать и рисовать связи';

/** Заголовок сверки: сколько схем из теста ещё не в концептуализации. */
export function ysqFoldTitle(missing: number): string {
  return missing === 0 ? 'Сверка с тестом на схемы · всё учтено' : `Сверка с тестом на схемы · ${missing} не в концептуализации`;
}
