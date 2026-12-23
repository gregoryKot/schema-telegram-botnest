import type { Prisma } from '@prisma/client';
import { clientKey } from './client-key';

// Комната клиента — одна: два подтверждения ждут друг друга (и между инстансами),
// иначе оба выписывают комнату в Zoom, а записывается только одна.
export const MEETING_TX = { maxWait: 10_000, timeout: 40_000 };

/** `$executeRaw`: лок возвращает void, `$queryRaw` его не читает. */
export async function lockClientMeeting(
  tx: Pick<Prisma.TransactionClient, '$executeRaw'>,
  contact: string,
): Promise<void> {
  const key = `meeting:${clientKey(contact)}`;
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${key}))`;
}
