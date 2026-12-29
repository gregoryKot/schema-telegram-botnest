// Контракт GET /api/journey. Счётчики — общий тип с фронтом; типы ленты — свои.
import type { JourneyCounts } from '../../shared/src/journey/journeyTypes';
import type { loadPracticeJourney } from './journey-practice-sessions.util';

type PracticeJourney = Awaited<ReturnType<typeof loadPracticeJourney>>;

export type JourneyItemType =
  | 'tracker_day'
  | 'note'
  | 'schema_diary'
  | 'mode_diary'
  | 'case'
  | 'gratitude'
  | 'practice'
  | 'plan_done'
  | 'ysq'
  | 'belief_check'
  | 'phrase_check'
  | 'letter'
  | 'flashcard'
  | 'safe_place'
  | 'schema_note'
  | 'mode_note';

export interface JourneyItem {
  type: JourneyItemType | PracticeJourney['items'][number]['type'];
  /** ISO-датавремя или YYYY-MM-DD (у дневных записей время не хранится) */
  at: string;
  /** id строки-источника — по нему фронт подтягивает содержимое записи
   * (через обычные расшифровывающие эндпоинты) для карточки-результата */
  id?: number;
  needId?: string;
  modeId?: string;
  schemaIds?: string[];
}

export interface JourneyData {
  counts: Required<JourneyCounts>;
  items: JourneyItem[];
}
