import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';

export const REQUEST_KEY_HEADER = 'idempotency-key';

/** Негодный ключ — как его отсутствие: сохранить запись важнее, чем отказать. */
export function readRequestKey(raw: unknown): string | undefined {
  return typeof raw === 'string' && /^[0-9a-f]{32}$/.test(raw)
    ? raw
    : undefined;
}

/** Ключ повтора создающего запроса (createOnce, шлёт shared/src/api/requestKey.ts). */
export const RequestKey = createParamDecorator(
  (_: unknown, ctx: ExecutionContext) =>
    readRequestKey(
      ctx.switchToHttp().getRequest<Request>().headers[REQUEST_KEY_HEADER],
    ),
);
