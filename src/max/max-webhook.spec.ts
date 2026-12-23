import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { SECRET_HEADER, webhookSecret } from './max-webhook.config';
import { MaxWebhookController } from './max-webhook.controller';
import { MaxWebhookGuard } from './max-webhook.guard';
import type { MaxInboundService } from './max-inbound.service';

const ctx = (headers: Record<string, string>) =>
  ({
    switchToHttp: () => ({ getRequest: () => ({ headers }) }),
  }) as unknown as ExecutionContext;

describe('вебхук MAX: гард и контроллер', () => {
  const saved = process.env.MAX_BOT_TOKEN;
  beforeAll(() => {
    process.env.MAX_BOT_TOKEN = 'test-token';
  });
  afterAll(() => {
    if (saved === undefined) delete process.env.MAX_BOT_TOKEN;
    else process.env.MAX_BOT_TOKEN = saved;
  });

  it('пускает только с секретом площадки', () => {
    const guard = new MaxWebhookGuard();
    const good = { [SECRET_HEADER]: webhookSecret('test-token') };
    expect(guard.canActivate(ctx(good))).toBe(true);
    expect(() => guard.canActivate(ctx({}))).toThrow(ForbiddenException);
  });

  it('передаёт событие сервису и отвечает ok', async () => {
    const handle = jest.fn().mockResolvedValue(undefined);
    const controller = new MaxWebhookController({
      handle,
    } as unknown as MaxInboundService);
    const update = { update_type: 'bot_started' };
    await expect(controller.receive(update)).resolves.toEqual({ ok: true });
    expect(handle.mock.calls).toEqual([[update]]);
  });
});
