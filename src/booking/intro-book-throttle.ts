import type { ExecutionContext } from '@nestjs/common';

// Бесплатное знакомство занимает слот без оплаты: с одного IP — не больше 3
// броней в сутки. Лимит — отдельный троттлер `intro`, он действует только на
// POST /booking/book без платного типа (тип в теле, декоратором не выразить).
export const INTRO_BOOK_LIMIT = 3;
export const INTRO_BOOK_TTL_MS = 24 * 3_600_000;

type Req = {
  method?: string;
  originalUrl?: string;
  url?: string;
  body?: { type?: unknown };
};

/** true — запрос НЕ бесплатная бронь, троттлер `intro` его пропускает. */
export function skipUnlessIntroBook(ctx: ExecutionContext): boolean {
  const req = ctx.switchToHttp().getRequest<Req>();
  const path = (req.originalUrl ?? req.url ?? '').split('?')[0];
  if (req.method !== 'POST' || !/\/booking\/book\/?$/.test(path)) return true;
  const type = req.body?.type;
  return !(type === undefined || type === null || type === 'INTRO_15');
}
