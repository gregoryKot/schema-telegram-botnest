// Исход /link, когда сводка не загрузилась: 4xx — wait (код устарел/лимит); 5xx и обрыв — our_side.
export type LinkFailOutcome = 'wait' | 'our_side';

/** Ошибка запроса билета со статусом ответа: по нему экран выбирает исход, текст — как прежде. */
export class TicketHttpError extends Error {
  readonly status: number;
  readonly reason?: string;
  constructor(message: string, status: number, reason?: string) {
    super(message);
    this.status = status;
    this.reason = reason;
  }
}

export function linkFailOutcome(e: unknown): LinkFailOutcome {
  return e instanceof TicketHttpError && e.status >= 400 && e.status < 500 ? 'wait' : 'our_side';
}
