import { lazy } from 'react';

// Код упражнений (рисует TaskExerciseHost) и списка заданий — отдельными чанками.
export const BeliefCheckEx = lazy(() => import('../../components/exercises/BeliefCheckEx').then(m => ({ default: m.BeliefCheckEx })));
export const SchemaEx = lazy(() => import('../../components/exercises/FlashcardEx').then(m => ({ default: m.SchemaEx })));
export const ModeEx = lazy(() => import('../../components/exercises/FlashcardEx').then(m => ({ default: m.ModeEx })));
export const LetterEx = lazy(() => import('../../components/exercises/LetterEx').then(m => ({ default: m.LetterEx })));
export const SafePlaceEx = lazy(() => import('../../components/exercises/SafePlaceEx').then(m => ({ default: m.SafePlaceEx })));
export const WarmWordsEx = lazy(() => import('../../components/exercises/WarmWordsEx').then(m => ({ default: m.WarmWordsEx })));
export const PhraseCheckEx = lazy(() => import('../../components/exercises/PhraseCheckEx').then(m => ({ default: m.PhraseCheckEx })));
export const SchemaFlashcard = lazy(() => import('../../components/SchemaFlashcard').then(m => ({ default: m.SchemaFlashcard })));
export const YSQTestSheet = lazy(() => import('../../components/YSQTestSheet').then(m => ({ default: m.YSQTestSheet })));
export const QuickEntrySheet = lazy(() => import('../../components/diary/QuickEntrySheet').then(m => ({ default: m.QuickEntrySheet })));
export const TasksHub = lazy(() => import('../tasks/TasksHub').then(m => ({ default: m.TasksHub })));
