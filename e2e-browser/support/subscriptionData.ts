// Клиент с активной подпиской: «Настройки → Данные → «Отменить подписку»» (MySubscriptionRow.tsx).
// Подписку заводит платёжный вебхук после оплаты, его сверка не проходит: test/browser-stub-contract
// кладёт строку Subscription (SUBSCRIPTION_ROW) напрямую и сверяет ответ ручки (SUBSCRIPTION_MINE).
import type { StubApiHandle } from './stubApi';

const NEXT = '2027-01-06T09:00:00.000Z';

/** Поля строки Subscription; цена — месячная из GET /api/subscription/options (stubPublic.ts). */
export const SUBSCRIPTION_ROW = {
  status: 'active',
  period: 'month',
  amount: 500,
  nextChargeAt: new Date(NEXT),
} as const;

/** subscription-mine.ts findMine: активная подписка аккаунта. */
export const SUBSCRIPTION_MINE = {
  'GET /api/subscription/mine': {
    subscription: {
      status: 'active',
      period: 'month',
      amount: 500,
      nextChargeAt: NEXT,
    },
  },
};

export const withSubscription = (api: StubApiHandle) =>
  api.overrides.set(
    'GET /api/subscription/mine',
    SUBSCRIPTION_MINE['GET /api/subscription/mine'],
  );
