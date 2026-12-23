import { api } from '../../api';
import { LOGIN_CONFIRM_OPEN_EVENT, LOGIN_CONFIRM_RESULT_EVENT, type LoginConfirmOutcome, type LoginConfirmVia } from '../../../../shared/src/share/loginConfirmAnalytics';

// События экрана сверки входа (/auth/confirm) для /stats: открыли и чем кончилось.
// Анонимно (/api/public-event): сессии на экране может не быть. В meta только перечислимое, без кода билета (№7).
export function trackConfirmOpen(via: LoginConfirmVia): void {
  api.trackPublicEvent(LOGIN_CONFIRM_OPEN_EVENT, { via });
}

export function trackConfirmResult(outcome: LoginConfirmOutcome): void {
  api.trackPublicEvent(LOGIN_CONFIRM_RESULT_EVENT, { outcome });
}
