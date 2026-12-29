// Контракт GET /api/journey (зеркало src/bot/journey-types.ts); вход для фронта — journeyMeta.

// Счётчики «сколько чего» из GET /api/journey (контракт бэкенда).
export interface JourneyCounts {
  trackerDays: number;
  notes: number;
  schemaDiary: number;
  modeDiary: number;
  cases: number;
  gratitudeDays: number;
  practices: number;
  plansDone: number;
  ysqTests: number;
  childhoodDone: boolean;
  beliefChecks: number;
  /** Разборы «Критик или забота?». */
  phraseChecks: number;
  letters: number;
  flashcards: number;
  safePlace: boolean;
  schemaNotes: number;
  modeNotes: number;
  /** Ответы себе по всем источникам «Тёплых слов». */
  selfAnswers: number;
  /** Сохранён план на трудный день; `moments` — см. path/moments, в старом ответе нет. */
  hardDayPlan: boolean;
  moments?: number;
  breathingSessions: number;
  groundingSessions: number;
  stopSessions: number;
}

export interface JourneyItem {
  /** Обычно JourneyItemType; незнакомое значение с бэка — не ошибка (фолбэк) */
  type: string;
  /** ISO-датавремя или YYYY-MM-DD */
  at: string;
  /** id строки-источника — для подтяжки содержимого записи */
  id?: number;
  needId?: string;
  modeId?: string;
  schemaIds?: string[];
}

export interface JourneyData {
  counts: JourneyCounts;
  items: JourneyItem[];
}
