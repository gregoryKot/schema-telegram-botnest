// Классификация *.controller.ts — guarded (A) / admin-key-gated (B) /
// public-by-design (C): единственный источник правды для двух трипваеров
// (route-auth и e2e-route-coverage; правило №4 — копий без сверки нет).
export { ANONYMOUS_BY_DESIGN } from './anonymous-routes';
export { OPTIONAL_AUTH_BY_DESIGN } from './optional-auth-routes';
import { readFileSync } from 'fs';
import { join } from 'path';
import { collectSourceFiles } from './collect-source-files';
import { GUARD_RE } from '../test-support/route-method-auth';

export const SRC = join(__dirname, '..');

export function walkControllers(dir: string = SRC): string[] {
  return collectSourceFiles(dir, {
    filter: (p) => p.endsWith('.controller.ts'),
  });
}

export const CONTROLLERS = walkControllers().map((p) =>
  p.replace(SRC + '/', ''),
);

// (C) Осознанно публичные контроллеры — каждый с обоснованием. Сокращать
// можно, добавлять — только с ревью безопасности.
export const PUBLIC_BY_DESIGN: Record<string, string> = {
  'api/health.controller.ts': 'liveness-проба, без данных',
  'api/client-errors.controller.ts':
    'телеметрия крашей фронта — без auth (краш до логина), троттлинг по IP + AlertLogger',
  'api/booking.controller.ts':
    'лид-форма с лендинга (XSS-экран, cap), уведомляет админа',
  'articles/articles.controller.ts': 'публичные статьи (GET)',
  'site-content/site-content.controller.ts': 'публичный контент лендинга (GET)',
  'booking/booking.controller.ts':
    'публичная запись: options/slots/book + capability-token by-token/cancel',
  'max/max-webhook.controller.ts':
    'вебхук бота MAX — секрет площадки в заголовке, MaxWebhookGuard',
  'booking/payment.controller.ts':
    'вебхук Robokassa — проверка подписи в сервисе, не @UseGuards',
  'donation/donation.controller.ts': 'анонимные пожертвования + вебхук',
  'subscription/subscription.controller.ts':
    'подписка: honeypot + capability-token by-token/cancel',
  'api/quiz.controller.ts':
    'мини-тесты без регистрации: статический контент из quiz-registry (GET), ' +
    'пользовательских данных нет, троттлинг по IP',
  'api/public-events.controller.ts':
    'анонимная аналитика мини-тестов и лендинга: только quiz_started/' +
    'quiz_completed/practice_link_click, meta режется по реестрам ' +
    '(тесты, места клика), userId = null, троттлинг по IP',
  'auth/auth-first-login.controller.ts':
    'ответ «впервые здесь?» до создания аккаунта: личность — в подписанной ' +
    'одноразовой httpOnly-куке, CSRF-заголовок, троттлинг по IP',
  // +auth-max (2026-07-30): вход из мини-аппа MAX, тот же способ, что POST telegram/webapp.
  'auth/auth-max.controller.ts':
    'вход из мини-аппа MAX: подписанный initData → сессия, ' +
    'подпись проверяется в MaxProvider/verifyMaxInitData, троттлинг по IP',
};

// (B) Admin-key-gated: заголовок x-admin-key, @UseGuards(AdminKeyGuard).
// Требуем этот гвард на каждом роут-методе.
export const ADMIN_KEY_GATED = new Set([
  'site-content/site-content-admin.controller.ts',
  'articles/articles-admin.controller.ts',
  'booking/booking-admin.controller.ts',
  'telegram/healthy-adult-admin.controller.ts',
  'telegram/analytics-admin.controller.ts',
  'booking/booking-calendar-admin.controller.ts', // тот же x-admin-key, что booking-admin
  'booking/booking-slot-step.controller.ts', // шаг начала слотов в админке, тот же x-admin-key
]);

export type Classification = 'guarded' | 'admin' | 'public' | 'unknown';

export function classify(rel: string): Classification {
  if (ADMIN_KEY_GATED.has(rel)) return 'admin';
  if (PUBLIC_BY_DESIGN[rel]) return 'public';
  const src = readFileSync(join(SRC, rel), 'utf8');
  if (GUARD_RE.test(src)) return 'guarded';
  return 'unknown';
}

/** Относительные пути (`api/diary.controller.ts`) контроллеров категории (A). */
export function guardedControllers(): string[] {
  return CONTROLLERS.filter((rel) => classify(rel) === 'guarded');
}
