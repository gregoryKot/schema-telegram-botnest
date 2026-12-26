import type { TaskExercise } from '../../../../shared/src/tasks/taskRoute';
import type { QuickTag } from '../../components/diary/quickEntry/quickEntryModel';

/** Упражнение, открытое поверх экрана (рисует TaskExerciseHost). */
export type OpenExercise =
  | { ex: 'belief' | 'letter' | 'safe' | 'warm' | 'phrase' | 'flashcard' | 'ysq' }
  | { ex: 'schema' | 'mode'; id?: string }
  /** «Дневник одной страницей»; tag — выбранный заранее. */
  | { ex: 'diary'; tag?: QuickTag };

export const EXERCISE_OF: Record<TaskExercise, 'belief' | 'letter' | 'safe' | 'flashcard'> = {
  belief_check: 'belief',
  letter_to_self: 'letter',
  safe_place: 'safe',
  flashcard: 'flashcard',
};
