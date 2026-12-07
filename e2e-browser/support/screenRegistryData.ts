// Данные стаба для записей реестра экранов (e2e-browser/screen-registry.spec.ts): id → что
// положить в стаб до перехода. Данные — формы сервера, сверку держит browser-stub-contract.
import type { StubApiHandle } from './stubApi';
import { todayStr } from '../../shared/src/utils/format';
import { stubNow } from './stubClock';
import { withNoAddressForm, withNoConsent } from './firstEntryData';
import { withChildhood } from './clientDataChildhood';
import { withPlans } from './clientDataPlans';
import { withPatterns, withYsq } from './clientDataYsq';
import { withPhraseCheck, withRatings } from './clientData';

const rated = withRatings;
/** Сегодня оценены четыре потребности из пяти: финал трекера — одним ответом. */
const fourToday = (api: StubApiHandle) =>
  api.ratingsByDay.set(todayStr(stubNow()), {
    attachment: 6,
    autonomy: 6,
    expression: 6,
    play: 6,
  });

export const SCREEN_DATA: Record<string, (api: StubApiHandle) => void> = {
  'ysq-data-delete-button': withYsq,
  'pattern-sheet': withPatterns,
  'mode-about-sheet': withPatterns,
  'schema-detail-sheet': withPatterns,
  'check-in-sheet': (api) => {
    rated(api);
    withPlans(api);
  },
  'history-confirm-dialog': withPlans,
  'address-form-picker': withNoAddressForm,
  'consent-screen': withNoConsent,
  'childhood-result': withChildhood,
  'childhood-delete-dialog': withChildhood,
  'therapist-sections': (api) => {
    api.therapy.connected = true;
  },
  'my-path-sheet': (api) => {
    api.therapy.connected = true;
    api.therapy.pathShown = true;
  },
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
