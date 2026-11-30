import { UnauthorizedException } from '@nestjs/common';
import { OptionalAuthGuard } from './optional-auth.guard';
import { TelegramAuthGuard } from '../api/telegram-auth.guard';

const ctx = (headers: Record<string, string>) =>
  ({ switchToHttp: () => ({ getRequest: () => ({ headers }) }) }) as never;

describe('OptionalAuthGuard', () => {
  const guard = new (OptionalAuthGuard as any)();

  it('гость без заголовков проходит', async () => {
    await expect(guard.canActivate(ctx({}))).resolves.toBe(true);
  });

  it('битый Bearer → 401, а не тихий гость', async () => {
    const spy = jest
      .spyOn(TelegramAuthGuard.prototype, 'canActivate')
      .mockRejectedValue(new UnauthorizedException());
    await expect(
      guard.canActivate(ctx({ authorization: 'Bearer x' })),
    ).rejects.toThrow(UnauthorizedException);
    spy.mockRestore();
  });
});
