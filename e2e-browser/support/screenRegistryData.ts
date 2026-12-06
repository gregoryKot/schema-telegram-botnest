// Данные стаба для записей реестра экранов (e2e-browser/screen-registry.spec.ts): id → что
// положить в стаб до перехода. Данные — формы сервера, сверку держит browser-stub-contract.
import type { StubApiHandle } from './stubApi';
import { todayStr } from '../../shared/src/utils/format';
import { withPhraseCheck, withRatings } from './clientData';

const rated = withRatings;
/** Сегодня оценены четыре потребности из пяти: финал трекера — одним ответом. */
const fourToday = (api: StubApiHandle) =>
  api.ratingsByDay.set(todayStr(), {
    attachment: 6,
    autonomy: 6,
    expression: 6,
    play: 6,
  });

export const SCREEN_DATA: Record<string, (api: StubApiHandle) => void> = {
  'history-sheet': rated,
  'need-history-sheet': rated,
  'index-info-sheet': rated,
  'weekly-card-sheet': rated,
  'need-advice-modal': rated,
  'achievements-dialog': rated,
  'achievement-detail': rated,
  'best-day-dialog': rated,
  'portrait-sheet': rated,
  'journey-detail-layer': rated,
  'phrase-history-card': withPhraseCheck,
  'note-sheet': fourToday,
  'tracker-completion': fourToday,
  'celebration-dialog': fourToday,
  'share-card-sheet': fourToday,
};
