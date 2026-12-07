// Первый вход: форма обращения не выбрана / согласия не приняты (экраны очереди входов). Ответ у
// такого пользователя другой, поэтому сверка (browser-stub-contract) заводит для него своего
// пользователя — `user` поля User, которыми он отличается от клиента чистых фикстур.
import type { StubApiHandle } from './stubApi';
import { FIXTURES } from './stubFixtures';

export const FIRST_ENTRY: Record<
  string,
  { fixture: unknown; user: Record<string, unknown> }
> = {
  // settings.controller.ts: `addressForm: s?.addressForm ?? null`.
  'GET /api/settings': {
    fixture: {
      ...(FIXTURES['GET /api/settings'] as object),
      addressForm: null,
    },
    user: { addressForm: null },
  },
  // BotService.getConsentState: ни принятого согласия, ни редакции.
  'GET /api/disclaimer': {
    fixture: { accepted: false, version: null },
    user: { disclaimerAccepted: false, consentVersion: null },
  },
};

export const withNoAddressForm = (api: StubApiHandle) => {
  api.settings.fields.addressForm = null;
};
export const withNoConsent = (api: StubApiHandle) => {
  api.overrides.set(
    'GET /api/disclaimer',
    FIRST_ENTRY['GET /api/disclaimer'].fixture,
  );
};
