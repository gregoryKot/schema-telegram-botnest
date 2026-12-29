// Экран сверки входа /auth/confirm: открыли (meta.via) и чем кончилось (meta.outcome).
// Парный allow-list бэка — src/analytics/login-confirm-events.constants.ts; шлёт webapp/src/pages/service/loginConfirmTracking.ts.
export const LOGIN_CONFIRM_OPEN_EVENT = 'login_confirm_open';
export const LOGIN_CONFIRM_RESULT_EVENT = 'login_confirm_result';
/** Код набирают руками, билет выписал этот же браузер (OwnTicketConfirm) или код вводят в кабинете (CabinetCodeConfirm). */
export type LoginConfirmVia = 'manual' | 'own' | 'cabinet';
/** Впустили · «это не я» · «код не найден» (истёк, использован, сети или сессии нет). */
export type LoginConfirmOutcome = 'confirmed' | 'denied' | 'notfound';
