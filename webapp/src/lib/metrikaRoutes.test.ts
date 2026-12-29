// Список публичных маршрутов Метрики + сверка с маршрутами App.tsx
// (правило №4 CLAUDE.md): новый маршрут без классификации роняет тест.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { isPublicMetrikaRoute } from './metrikaRoutes';
import { WEBVISOR_PATHS } from './webvisorRoutes';
import { LINKS_PAGE_ALIASES } from '../pages/links/linksAliases';

const isWebvisorRecordRoute = (p: string) => WEBVISOR_PATHS.test(p);

// Маршруты, которым счётчик НЕЛЬЗЯ: вход, аккаунт, кабинет, приложение, админка.
// Редиректы (Navigate) и '*' сюда не входят — страницы у них нет.
const PRIVATE = [
  '/admin', '/login', '/auth/callback', '/auth/confirm', '/auth/2fa',
  '/auth/first', '/auth/error', '/link', '/sheet/:id', '/account', '/account/merge',
  '/today', '/diary', '/more', '/schemas', '/profile', '/practice', '/cabinet', '/cabinet/:clientId', '/cabinet/:clientId/:tab',
];
const REDIRECTS = ['/code', '/booking-admin', '/articles-admin', ...LINKS_PAGE_ALIASES, '/help', '/exercises', '*'];

function appRoutePaths(): string[] {
  const src = readFileSync(resolve(__dirname, '../App.tsx'), 'utf8');
  return [...new Set([...src.matchAll(/path:\s*'([^']+)'/g)].map((m) => m[1]))];
}
const sample = (path: string) => path.replace(/:[A-Za-z]+/g, 'x');

describe('isPublicMetrikaRoute', () => {
  it.each(['/', '/articles', '/articles/some-slug', '/reviews', '/privet', '/tests', '/tests/mode-quiz',
    '/subscribe', '/donate', '/privacy', '/offer', '/install', '/book', '/booking/paid', '/booking/manage', '/articles/'])(
    '%s — публичный', (p) => expect(isPublicMetrikaRoute(p)).toBe(true));

  it.each(['/today', '/diary', '/more', '/cabinet', '/cabinet/42', '/account', '/account/merge', '/login',
    '/auth/callback', '/link', ...LINKS_PAGE_ALIASES, '/admin', '/app/', '/app/today', '/profile', '/practice'])(
    '%s — закрыт', (p) => expect(isPublicMetrikaRoute(p)).toBe(false));

  it('сегментное сравнение: /articles-admin и /booking-admin — не публичные', () => {
    expect(isPublicMetrikaRoute('/articles-admin')).toBe(false);
    expect(isPublicMetrikaRoute('/booking-admin')).toBe(false);
    expect(isPublicMetrikaRoute('/articles/')).toBe(true);
    expect(isPublicMetrikaRoute('/tests/')).toBe(true); // «/tests» с хвостовым слэшем — список тестов
  });
});

describe('сверка с маршрутами App.tsx', () => {
  it('каждый маршрут классифицирован: публичный, закрытый или редирект', () => {
    const unknown = appRoutePaths().filter((p) => {
      if (PRIVATE.includes(p) || REDIRECTS.includes(p)) return false;
      return !isPublicMetrikaRoute(sample(p));
    });
    expect(unknown).toEqual([]);
  });

  it('закрытые маршруты действительно закрыты, а публичные не попали в закрытые', () => {
    for (const p of PRIVATE) expect(isPublicMetrikaRoute(sample(p))).toBe(false);
    const routes = appRoutePaths();
    for (const p of PRIVATE) expect(routes).toContain(p); // протухшая запись тоже красная
  });
});

describe('isWebvisorRecordRoute (allow-list записи экрана)', () => {
  it.each(['/', '/articles', '/articles/', '/articles/some-slug', '/reviews'])(
    '%s — писать', (p) => expect(isWebvisorRecordRoute(p)).toBe(true));

  it.each(['/book', '/booking/paid', '/booking/manage', '/subscribe', '/donate', '/privacy',
    '/offer', '/tests', '/admin', '/articles-admin', '/booking-admin', '/reviews/x', '//', '/articlesx'])(
    '%s — не писать', (p) => expect(isWebvisorRecordRoute(p)).toBe(false));

  it('allow-list записи — подмножество публичных маршрутов Метрики (запись без счётчика бессмысленна)', () => {
    for (const p of ['/', '/articles', '/articles/', '/articles/some-slug', '/reviews']) {
      expect(isWebvisorRecordRoute(p) && isPublicMetrikaRoute(p)).toBe(true);
    }
  });

  it('каждый маршрут App.tsx, не попавший в allow-list, остаётся закрытым для записи (новый маршрут пишется только осознанно)', () => {
    const recorded = appRoutePaths().filter((p) => isWebvisorRecordRoute(sample(p))).sort();
    expect(recorded).toEqual(['/', '/articles', '/articles/:slug', '/reviews']);
  });
});
