import { AccountService } from './account.service';

// Форма запросов к User: без этих ассертов мутанты Stryker (пустые where/select)
// выживали, а рассылка и роль читались бы не теми строками.
describe('AccountService — форма запросов', () => {
  it('getUserRole читает роль по id и только её', async () => {
    const findUnique = jest.fn().mockResolvedValue({ role: 'THERAPIST' });
    const service = new AccountService({ user: { findUnique } } as any);

    await service.getUserRole(7n);

    expect(findUnique).toHaveBeenCalledWith({
      where: { id: 7n },
      select: { role: true },
    });
  });

  it('telegramIdsFor ищет отвязавших Telegram среди переданных id', async () => {
    const findMany = jest.fn().mockResolvedValue([]);
    const prisma = {
      authProvider: { findMany: jest.fn().mockResolvedValue([]) },
      user: { findMany },
    } as any;

    await new AccountService(prisma).telegramIdsFor([5n, 6n]);

    expect(findMany).toHaveBeenCalledWith({
      where: { id: { in: [5n, 6n] }, telegramUnlinkedAt: { not: null } },
      select: { id: true, telegramUnlinkedAt: true },
    });
  });
});
