import { api } from '../../api';
import type { LoginConfirmOutcome, LoginConfirmVia } from '../../../../shared/src/share/analytics';

// События экрана сверки входа (/auth/confirm) для /stats: открыли и чем кончилось.
// Анонимно (/api/public-event): сессии на экране может не быть. Литералы — их сверяет analytics-sync; в meta только перечислимое, без кода билета (№7).
export function trackConfirmOpen(via: LoginConfirmVia): void {
  api.trackPublicEvent('login_confirm_open', { via });
}

export function trackConfirmResult(outcome: LoginConfirmOutcome): void {
  api.trackPublicEvent('login_confirm_result', { outcome });
}
