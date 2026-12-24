// Payload `/start`: при `bot.command('start')` Telegraf кладёт его в `ctx.payload`, а `startPayload` есть
// только у `bot.start()` — читаем оба. Тест идёт через настоящий telegraf (start-payload.seam.spec.ts).
export function readStartPayload(ctx: {
  payload?: unknown;
  startPayload?: unknown;
}): string | undefined {
  const raw = ctx.payload ?? ctx.startPayload;
  return typeof raw === 'string' && raw.length > 0 ? raw : undefined;
}
