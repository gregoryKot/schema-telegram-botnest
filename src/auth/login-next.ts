// Куда ведёт удавшийся вход — одна развилка на OAuth-колбэк и на ответ «впервые» (first-login/).
import type { SignInOutcome } from './auth-flow.service';

export function loginNextPath(
  outcome: Exclude<SignInOutcome, { kind: 'merge' }>,
  ticketCode: string | null,
): string {
  if (outcome.kind === 'totp_challenge') {
    // Билет доживает до второго шага (после кода 2FA) — иначе человек с
    // включённой двухфакторкой упёрся бы в тупик до истечения билета.
    const tail = ticketCode ? `&ticket=${encodeURIComponent(ticketCode)}` : '';
    return `/auth/2fa?token=${encodeURIComponent(outcome.challengeToken)}${tail}`;
  }
  // Билет НЕ одобряем молча (device-code phishing, 2026-08-31): код в
  // `?ticket=` мог подставить кто угодно — ЯВНОЕ подтверждение на экране сверки.
  // Токена в адресе нет (login-CSRF, аудит 2026-11): сессию фронт берёт refresh-ом по куке.
  return ticketCode
    ? `/auth/confirm?code=${encodeURIComponent(ticketCode)}`
    : '/auth/callback';
}
