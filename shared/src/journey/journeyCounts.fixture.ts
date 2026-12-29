// Нулевые счётчики «Моего пути» — общая фикстура тестов (№11); новое поле
// забыть нельзя: тип JourneyCounts обязывает.
import type { JourneyCounts } from './journeyMeta';

export const EMPTY_JOURNEY_COUNTS: JourneyCounts = {
  trackerDays: 0,
  notes: 0,
  schemaDiary: 0,
  modeDiary: 0,
  cases: 0,
  gratitudeDays: 0,
  practices: 0,
  plansDone: 0,
  ysqTests: 0,
  childhoodDone: false,
  beliefChecks: 0,
  phraseChecks: 0,
  letters: 0,
  flashcards: 0,
  safePlace: false,
  schemaNotes: 0,
  modeNotes: 0,
  selfAnswers: 0,
  hardDayPlan: false,
  breathingSessions: 0,
  groundingSessions: 0,
  stopSessions: 0,
};
