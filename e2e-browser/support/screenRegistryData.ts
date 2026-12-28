// Данные стаба для записей реестра экранов (e2e-browser/screen-registry.spec.ts): id → что
// положить в стаб до перехода. Данные — формы сервера, сверку держит browser-stub-contract.
import type { Page } from '@playwright/test';
import type { StubApiHandle } from './stubApi';
import { stubNow } from './stubClock';
import { withNoAddressForm, withNoConsent } from './firstEntryData';
import { withChildhood } from './clientDataChildhood';
import { withPlans } from './clientDataPlans';
import { withPatterns, withYsq } from './clientDataYsq';
import {
  JOURNEY_COUNTS_ZERO,
  withPhraseCheck,
  withRatings,
} from './clientData';
import { withFormerClient, withTherapistMap } from './liveClientData';
import { withSubscription } from './subscriptionData';
import { withTotp } from './totpData';
import { fourToday, fourTodaySecondDay } from './screenTrackerData';
import { OFFLINE_CLIENT } from './therapistCabinet';

const rated = withRatings;
const DAY = 86_400_000;

/** Устройство, где сайт открывали 10 дней назад, окна доната ещё не было (DonateNudge.tsx). */
const seenTenDaysAgo = (page: Page) =>
  page.addInitScript(
    (at) => {
      try {
        localStorage.setItem('donateNudgeSeen', String(at));
      } catch {
        // about:blank до первой навигации: у документа нет хранилища.
      }
    },
    stubNow().getTime() - 10 * DAY,
  );

/** «Поделиться» устройства отказал (shareCanvasImage бросает): путь листа с текстом. */
const shareFails = (page: Page) =>
  page.addInitScript(() => {
    navigator.canShare = () => true;
    navigator.share = () =>
      Promise.reject(new DOMException('Share denied', 'NotAllowedError'));
    // Запись в буфер (запасной путь листа) в headless без жеста — NotAllowedError: глушим.
    if (navigator.clipboard)
      navigator.clipboard.writeText = () => Promise.resolve();
  });
/** В разборе выбрана схема с записью: снять её можно только через подтверждение. */
const withFullConceptSchema = (api: StubApiHandle) =>
  api.overrides.set(`GET /api/therapy/full-concept/${OFFLINE_CLIENT.urlCode}`, {
    data: {
      schemas: { main: [{ schemaId: 'mistrust', experience: 'запись' }] },
    },
    version: '2026-11-01T09:00:00.000Z',
    unreadable: false,
  });

/** В разборе есть цель с названием: удаление спросит подтверждение. */
const withFullConceptGoal = (api: StubApiHandle) =>
  api.overrides.set(`GET /api/therapy/full-concept/${OFFLINE_CLIENT.urlCode}`, {
    data: { goals: { items: [{ id: 'g', title: 'говорить о своём' }] } },
    version: '2026-11-01T09:00:00.000Z',
    unreadable: false,
  });

/** id → что положить в стаб (и в страницу: хранилище, API устройства) до перехода; промис ждут. */
export const SCREEN_DATA: Record<
  string,
  (api: StubApiHandle, page: Page) => unknown
> = {
  'ysq-data-delete-button': withYsq,
  'mode-map-banner': withTherapistMap,
  'former-clients-sheet': withFormerClient,
  'former-client-card': withFormerClient,
  'my-subscription-row': withSubscription,
  'step-up-dialog': withTotp,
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
  'fallback-text-sheet': (api, page) => {
    rated(api);
    return shareFails(page);
  },
  'donate-nudge': (_, page) => seenTenDaysAgo(page),
  'need-advice-modal': rated,
  'achievements-dialog': rated,
  'achievement-detail': rated,
  'best-day-dialog': rated,
  'portrait-sheet': rated,
  'journey-detail-layer': rated,
  'therapist-full-concept-remove': withFullConceptSchema,
  'therapist-full-concept-delete': withFullConceptGoal,
  'phrase-history-card': withPhraseCheck,
  'note-sheet': fourToday,
  'tracker-completion': fourToday,
  'celebration-dialog': fourTodaySecondDay,
  'share-card-sheet': fourToday,
  'hard-day-plan-sheet': (api) =>
    api.overrides.set('GET /api/journey', {
      counts: { ...JOURNEY_COUNTS_ZERO, hardDayPlan: true },
      items: [],
    }),
  'reply-sheet': (api) =>
    api.overrides.set('GET /api/diary/mode', [
      {
        id: 1,
        modeId: 'detached_self_soother',
        situation: 'Вечер',
        actualNeed: 'привязанность',
        createdAt: stubNow().toISOString(),
      },
    ]),
  'critic-sheet': (api) =>
    api.overrides.set('GET /api/diary/mode', [
      {
        id: 1,
        modeId: 'punitive_critic',
        situation: 'Ошибка',
        createdAt: stubNow().toISOString(),
      },
    ]),
};
