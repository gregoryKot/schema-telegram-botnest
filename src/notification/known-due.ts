// Строки очереди из БД: `type` там — свободная строка, расшифровка payload и проверка типа.
import { Logger } from '@nestjs/common';
import { NOTIFICATION_CHANNELS } from './notification-channels';
import { decryptPayload } from './notification-payload.crypto';
import type { NotificationType } from './notification.types';

export interface DueNotification {
  id: number;
  userId: bigint;
  type: NotificationType;
  payload: unknown;
  sendAt: Date;
}

type StoredRow = Omit<DueNotification, 'type'> & { type: string };

const logger = new Logger('NotificationQueue');

// Список известных типов — ключи карты каналов: она исчерпывающая по Record<NotificationType>.
export const isNotificationType = (type: string): type is NotificationType =>
  Object.prototype.hasOwnProperty.call(NOTIFICATION_CHANNELS, type);

/** Неизвестный тип — в лог и снят: отправить его нечем, а в очереди он висел бы вечно. */
export async function toDue(
  rows: StoredRow[],
  drop: (id: number) => Promise<void>,
): Promise<DueNotification[]> {
  const due: DueNotification[] = [];
  for (const row of rows) {
    const { type } = row;
    if (isNotificationType(type)) {
      due.push({ ...row, type, payload: decryptPayload(row.payload) });
    } else {
      logger.error(`Unknown notification type=${type} id=${row.id} — skipped`);
      await drop(row.id);
    }
  }
  return due;
}
