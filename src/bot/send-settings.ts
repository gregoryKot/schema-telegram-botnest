import { remindersOn } from '../notification/notify-toggles';
import { legacyChatId } from '../auth/telegram-identity';

// Настройки отправки уведомления — вынесено из account.service.ts (правило
// №10): очередь (telegram.schedule-queue.ts) читает их пачкой одним запросом
// с адресом в Telegram; подписки на уведомления в приложении добавляет
// загрузчик send-settings.load.ts.

/**
 * Что нужно знать про человека, чтобы отправить ему уведомление: тихие часы,
 * форма обращения и КУДА писать — два адреса: `chatId` (Telegram; null — нет
 * телеграм-входа) и `hasPush` (есть подписка на уведомления в приложении,
 * src/push/). Какой из них берёт очередь — notify-channel.ts.
 */
export interface SendSettings {
  tz: string;
  start: number;
  end: number;
  form: string | null;
  chatId: bigint | null;
  /** user_id в MAX (вход через мини-апп MAX); null — входа нет. */
  maxUserId: string | null;
  /** Есть подписка на уведомления в приложении и VAPID-ключи заданы. */
  hasPush: boolean;
  /** Пауза уведомлений (R5): очередь снимает проактивные, пока она идёт. */
  pausedUntil: Date | null;
  /** «Напоминания» включены (notify-toggles.ts): иначе очередь снимает practice_reminder и pre_reminder. */
  remindersOn: boolean;
}

/**
 * Куда писать этому аккаунту. Сначала — привязка AuthProvider (единственный
 * верный ответ для слитых аккаунтов и для входов через сайт). Без привязки —
 * legacyChatId: старый пользователь бота пишется по самому userId, если
 * Telegram не отвязан в кабинете. `null` — писать некуда.
 */
function resolveChatId(
  userId: bigint,
  providerId: string | undefined,
  unlinked: boolean,
): bigint | null {
  if (providerId !== undefined && /^\d{1,20}$/.test(providerId)) {
    return BigInt(providerId);
  }
  return legacyChatId(userId, unlinked);
}

/** Что очередь читает про человека — одним запросом с адресом. */
export const SEND_SETTINGS_SELECT = {
  id: true,
  notifyTimezone: true,
  notifyQuietStart: true,
  notifyQuietEnd: true,
  notifyPausedUntil: true,
  notifyEnabled: true,
  notifyReminderEnabled: true,
  addressForm: true,
  telegramUnlinkedAt: true,
  // Адрес берём тем же запросом, что и настройки: очередь читает и то и
  // другое на одном тике, второй роундтрип здесь был бы дублем механики.
  // Telegram и MAX — адреса очереди; у каждого берём последнюю привязку.
  authProviders: {
    where: { provider: { in: ['telegram', 'max'] as string[] } },
    select: { provider: true, providerId: true },
    orderBy: { id: 'desc' },
  },
} as const;

export function toSendSettings(
  r: {
    id: bigint;
    notifyTimezone: string;
    notifyQuietStart: number;
    notifyQuietEnd: number;
    notifyPausedUntil?: Date | null;
    notifyEnabled?: boolean;
    notifyReminderEnabled?: boolean;
    addressForm: string | null;
    telegramUnlinkedAt?: Date | null;
    authProviders?: { provider?: string; providerId: string }[];
  },
  hasPush = false,
): SendSettings {
  return {
    tz: r.notifyTimezone,
    start: r.notifyQuietStart,
    end: r.notifyQuietEnd,
    form: r.addressForm,
    chatId: resolveChatId(
      r.id,
      r.authProviders?.find((p) => (p.provider ?? 'telegram') === 'telegram')
        ?.providerId,
      !!r.telegramUnlinkedAt,
    ),
    maxUserId:
      r.authProviders?.find((p) => p.provider === 'max')?.providerId ?? null,
    hasPush,
    pausedUntil: r.notifyPausedUntil ?? null,
    remindersOn: remindersOn(r),
  };
}
