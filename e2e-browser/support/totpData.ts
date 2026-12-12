// Аккаунт с включённой 2FA: привязка способа входа сначала просит код (окно StepUpDialog). Сверка
// (browser-stub-contract) заводит такого пользователя со своими полями User, как FIRST_ENTRY:
// 2FA включает подтверждённый код настройки — у строки появляется totpEnabledAt.
import type { StubApiHandle } from './stubApi';
import type { UserCase } from './firstEntryData';
import { FIXTURES } from './stubFixtures';

const user = { totpEnabledAt: new Date('2026-11-01T09:00:00.000Z') };

export const TOTP_ACCOUNT: Record<string, UserCase> = {
  // auth.controller.ts me(): 2FA включена, резервных кодов нет.
  'GET /api/auth/me': {
    fixture: {
      ...(FIXTURES['GET /api/auth/me'] as object),
      totp: { enabled: true, recoveryCodesLeft: 0 },
    },
    user,
  },
  // step-up.ts StepUpGuard: без заголовка x-totp-code — 403 с причиной.
  'GET /api/auth/link-token': {
    fixture: {
      message: 'Нужен код двухфакторной защиты',
      reason: 'totp_required',
    },
    user,
    status: 403,
  },
};

export function withTotp(api: StubApiHandle): void {
  for (const [key, c] of Object.entries(TOTP_ACCOUNT)) {
    api.overrides.set(key, c.fixture);
    if (c.status) api.statuses.set(key, c.status);
  }
}
