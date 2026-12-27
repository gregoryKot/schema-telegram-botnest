// «Полная концептуализация» (кабинет терапевта, только сайт) — открытие экрана, печать, копирование, пример.
// Без meta. Имя в trackEvent — литералом: так его видит трипваер analytics-sync.
export const CONCEPT_FULL_OPEN_EVENT = 'concept_full_open';

interface Tracker {
  trackEvent(name: string): void;
}

export function trackConceptFullPrinted(api: Tracker): void {
  api.trackEvent('concept_full_printed');
}

/** Шлётся только после удавшегося копирования. */
export function trackConceptFullCopied(api: Tracker): void {
  api.trackEvent('concept_full_copied');
}

/** Открыт «Пример заполнения» целиком: из оглавления или с вопроса. */
export function trackConceptFullExample(api: Tracker): void {
  api.trackEvent('concept_full_example');
}
