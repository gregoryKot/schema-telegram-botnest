import { BookingStatus } from '@prisma/client';
import { Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { tryDecrypt } from '../utils/crypto';
import { clientKeyCandidates, clientKeySources } from './client-key';

// Постоянная комната клиента (ClientMeeting) живёт, пока её держит бронь:
// не отменённая и не обезличенная. Иначе строка — ПДн без цели и удаляется.
// Комнату в Zoom без строки снимает /scrub_foreign (zoom-orphans.ts). Новая
// бронь между проверкой и удалением безвредна: confirm создаст комнату заново.
const logger = new Logger('ClientMeetingRelease');
// Комнату пишет confirm уже после смены статуса: свежие строки не трогаем.
const SWEEP_GRACE_MS = 3_600_000;

function keysOf(contact: string): string[] {
  return [...clientKeyCandidates(contact), ...clientKeySources(contact)];
}

/** Ключи комнат, которые держат живые брони; null — контакт не прочитан. */
async function holderKeys(prisma: PrismaService): Promise<Set<string> | null> {
  const rows = await prisma.booking.findMany({
    where: { anonymizedAt: null, status: { not: BookingStatus.CANCELLED } },
    select: { clientContact: true },
  });
  const keys = new Set<string>();
  for (const { clientContact } of rows) {
    if (!clientContact) continue;
    const r = tryDecrypt(clientContact);
    if (!r.ok && r.looksCipher) return null;
    keysOf(r.ok ? r.text : clientContact).forEach((k) => keys.add(k));
  }
  return keys;
}

/** Отмена брони: комната клиента удаляется, если других живых броней нет. */
export async function releaseClientMeeting(
  prisma: PrismaService,
  contact: string,
): Promise<number> {
  try {
    const keys = keysOf(contact);
    const held = await holderKeys(prisma);
    if (!held || keys.some((k) => held.has(k))) return 0;
    const { count } = await prisma.clientMeeting.deleteMany({
      where: { clientKey: { in: keys } },
    });
    return count;
  } catch (err) {
    logger.error('client meeting release failed', err as Error);
    return 0;
  }
}

/** Ежедневно после обезличивания: комнаты без живой брони удаляются. */
export async function pruneClientMeetings(
  prisma: PrismaService,
  now: Date,
): Promise<number> {
  try {
    const held = await holderKeys(prisma);
    if (!held) {
      logger.warn('client meeting sweep skipped: unreadable contact');
      return 0;
    }
    const rows = await prisma.clientMeeting.findMany({
      where: { createdAt: { lt: new Date(now.getTime() - SWEEP_GRACE_MS) } },
      select: { clientKey: true },
    });
    const stale = rows.map((r) => r.clientKey).filter((k) => !held.has(k));
    if (stale.length === 0) return 0;
    const { count } = await prisma.clientMeeting.deleteMany({
      where: { clientKey: { in: stale } },
    });
    logger.log(`комнаты клиентов без живой брони: удалено ${count}`);
    return count;
  } catch (err) {
    logger.error('client meeting sweep failed', err as Error);
    return 0;
  }
}
