// Сверка стаба админки (e2e-browser/support/stubAdmin.ts) по форме, не по значению:
// ответы зависят от env (status) и сида базы (фразы канала, статьи).
import { INestApplication } from '@nestjs/common';
import request from 'supertest';

export const ADMIN_KEY = 'e2e-stub-contract-admin-key-0123456789abcdef';
// Query, с которым ручку зовёт сайт (webapp/src/api.ts); без from/to календарь — 400.
const ADMIN_QUERIES: Record<string, string> = {
  'GET /api/booking/admin/list': '?filter=upcoming',
  'GET /api/booking/admin/calendar': '?from=2026-11-02&to=2026-11-08',
};

export function getAsAdmin(app: INestApplication, key: string) {
  return request(app.getHttpServer())
    .get(key.split(' ')[1] + (ADMIN_QUERIES[key] ?? ''))
    .set('x-admin-key', ADMIN_KEY);
}

/** Расхождения формы `actual` (ответ сервера) с `stub`: ключи объектов, массив/объект, тип
 *  примитива. null с любой стороны — совместим (поле nullable); пустой массив — без элементов. */
export function shapeDiff(actual: unknown, stub: unknown, at = '$'): string[] {
  if (actual === null || stub === null) return [];
  if (Array.isArray(actual) || Array.isArray(stub)) {
    if (!Array.isArray(actual) || !Array.isArray(stub)) {
      return [`${at}: сервер ${kind(actual)}, стаб ${kind(stub)}`];
    }
    if (stub.length === 0) return [];
    const all = actual.flatMap((v) => shapeDiff(v, stub[0], `${at}[*]`));
    return [...new Set(all)];
  }
  if (typeof actual === 'object' && typeof stub === 'object') {
    const a = actual as Record<string, unknown>;
    const s = stub as Record<string, unknown>;
    const keys = [...new Set([...Object.keys(a), ...Object.keys(s)])].sort();
    return keys.flatMap((k) =>
      !(k in a)
        ? [`${at}.${k}: нет у сервера`]
        : !(k in s)
          ? [`${at}.${k}: нет у стаба`]
          : shapeDiff(a[k], s[k], `${at}.${k}`),
    );
  }
  return typeof actual === typeof stub
    ? []
    : [`${at}: сервер ${kind(actual)}, стаб ${kind(stub)}`];
}

function kind(v: unknown): string {
  return Array.isArray(v) ? 'array' : v === null ? 'null' : typeof v;
}
