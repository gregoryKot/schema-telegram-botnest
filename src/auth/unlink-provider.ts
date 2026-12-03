// Отвязка способа входа без риска остаться совсем без входа (аудит 2026-10).
//
// Одна транзакция Serializable (Postgres SSI): из двух конкурентных отвязок
// проходит одна, вторая получает P2034, перечитывает и видит Conflict —
// иначе обе видели «два способа» и аккаунт оставался без входа. READ COMMITTED
// не годится: не видит чужого незакоммиченного удаления. Удаляем по id строк
// и откатываемся броском, если входа не осталось.
import { ConflictException } from '@nestjs/common';
import type { PrismaService } from '../prisma/prisma.service';
import { inSerializableTx } from '../prisma/serializable-retry';
import { isTelegramUserId } from './user-id-range';

// Текст идёт на экран как есть (humanizeResponseError пропускает русский):
// английская строка подменялась общим «Не удалось отвязать способ входа», и
// человек не узнавал причину (QA 2026-11, М2).
export const LAST_METHOD_MESSAGE =
  'После отвязки в аккаунт будет не войти. Сначала нужно привязать VK ID или Яндекс ID.';

/**
 * Чем входят: VK ID и Яндекс ID — на сайте, Telegram и MAX — внутри мессенджера.
 * Почта (вход отключён, ч. 10 ст. 8 149-ФЗ) и Google входом не считаются.
 * Копия — webapp/src/pages/account/accountMethods.ts (сверка — accountMethods.test.ts).
 */
export const LOGIN_PROVIDERS: readonly string[] = [
  'vk',
  'yandex',
  'telegram',
  'max',
];

/** Останется ли вход: строка из LOGIN_PROVIDERS или номер из Telegram (входит через бота и без строки). */
function keepsLogin(
  userId: bigint,
  rows: Array<{ provider: string }>,
): boolean {
  return (
    isTelegramUserId(userId) ||
    rows.some((r) => LOGIN_PROVIDERS.includes(r.provider))
  );
}

export async function unlinkProviderSafely(
  prisma: PrismaService,
  userId: bigint,
  provider: string,
): Promise<void> {
  await inSerializableTx(
    prisma,
    async (tx) => {
      const all = await tx.authProvider.findMany({
        where: { userId },
        select: { id: true, provider: true },
      });
      const victims = all.filter((r) => r.provider === provider);
      // Все строки провайдера уходят разом (две строки одного провайдера — тоже).
      const rest = all.filter((r) => r.provider !== provider);
      if (!keepsLogin(userId, rest)) {
        throw new ConflictException(LAST_METHOD_MESSAGE);
      }
      // Отметка для legacyChatId — и без строки; привязка её не снимает: строка сильнее фолбэка.
      if (provider === 'telegram') {
        await tx.user.update({
          where: { id: userId },
          data: { telegramUnlinkedAt: new Date() },
        });
      }
      if (victims.length === 0) return;
      await tx.authProvider.deleteMany({
        where: { id: { in: victims.map((r) => r.id) } },
      });
      // Откат броском: если после удаления входа не осталось — не коммитим.
      const left = await tx.authProvider.findMany({
        where: { userId },
        select: { provider: true },
      });
      if (!keepsLogin(userId, left)) {
        throw new ConflictException(LAST_METHOD_MESSAGE);
      }
    },
    () =>
      new ConflictException('Способы входа менялись одновременно — повторите'),
  );
}
