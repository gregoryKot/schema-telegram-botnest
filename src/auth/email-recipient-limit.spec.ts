import { AuthAccountController } from './auth-account.controller';
import type { ExecutionContext } from '@nestjs/common';
import {
  EmailRecipientLimitGuard,
  recipientKey,
  RECIPIENT_WINDOWS,
} from './email-recipient-limit.guard';

// Счётчик в памяти вместо $queryRaw; атомарность самого SQL проверяет
// test/throttle-storage.e2e-spec.ts.
function makeGuard() {
  const hits = new Map<string, number>();
  const prisma = {
    $queryRaw: jest.fn((_sql: TemplateStringsArray, key: string) => {
      hits.set(key, (hits.get(key) ?? 0) + 1);
      const [, name] = key.split(':');
      const window = RECIPIENT_WINDOWS.find((w) => w.name === name)!;
      const until = new Date(Date.now() + window.ttl);
      return Promise.resolve([
        {
          hits: hits.get(key),
          expiresAt: until,
          blockedUntil: hits.get(key)! > window.limit ? until : null,
        },
      ]);
    }),
  };
  return { guard: new EmailRecipientLimitGuard(prisma as never), hits };
}

const ctx = (body: unknown) =>
  ({
    switchToHttp: () => ({ getRequest: () => ({ body }) }),
  }) as unknown as ExecutionContext;

describe('EmailRecipientLimitGuard — письма на один адрес', () => {
  it('сверх лимита — 429, кто бы ни просил; другой адрес проходит', async () => {
    const { guard } = makeGuard();
    const send = (email: string) => guard.canActivate(ctx({ email }));
    for (let i = 0; i < RECIPIENT_WINDOWS[0].limit; i++)
      await expect(send('a@b.ru')).resolves.toBe(true);
    // Регистр и пробелы нового бюджета не дают.
    await expect(send(' A@B.ru ')).rejects.toMatchObject({ status: 429 });
    await expect(send('c@b.ru')).resolves.toBe(true);
  });

  it('стоит на ручке привязки почты, после входа и step-up', () => {
    const guards = Reflect.getMetadata(
      '__guards__',
      AuthAccountController.prototype.emailLinkToAccount,
    ) as unknown[];
    expect(guards.at(-1)).toBe(EmailRecipientLimitGuard);
  });

  it('адрес в ключ счётчика открытым не попадает', () => {
    expect(recipientKey('hour', 'a@b.ru')).not.toContain('a@b.ru');
  });

  it('не строка — пропускает к валидации, счётчик не трогает', async () => {
    const { guard, hits } = makeGuard();
    await expect(guard.canActivate(ctx({ email: 5 }))).resolves.toBe(true);
    await expect(guard.canActivate(ctx(undefined))).resolves.toBe(true);
    expect(hits.size).toBe(0);
  });
});
