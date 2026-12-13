import { isTelegramUserId } from '../auth/user-id-range';
import {
  telegramIdFor,
  type AuthProviderReader,
} from '../auth/telegram-identity';

// «Написать терапевту» (Т8 (В)): клиенту уходит готовая ссылка, а не Telegram ID терапевта.
// Чат — по Telegram-входу; бот-аккаунт без строки входа — его номер и есть Telegram ID,
// веб-аккаунт без Telegram — чата нет.
export async function therapistChatUrl(
  prisma: AuthProviderReader,
  therapistId: bigint | null,
): Promise<string | null> {
  if (therapistId === null) return null;
  const tg =
    (await telegramIdFor(prisma, therapistId)) ??
    (isTelegramUserId(therapistId) ? therapistId : null);
  return tg === null ? null : `tg://user?id=${tg}`;
}
