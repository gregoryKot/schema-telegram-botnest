import { NotFoundException } from '@nestjs/common';
import type { PrismaService } from '../prisma/prisma.service';

// Клиент в therapy-API адресуется кодом карточки (urlCode), а не числовым id: у
// вошедших через Telegram id — их Telegram ID (Т8). Старый id пока принимается рядом.

/** Формат кода — тот же, что в shared/src/utils/clientRef.ts (сверка в спеке). */
export const CLIENT_CODE_RE = /^[a-hjkmnp-s]{8}$/;

/** Какие связи терапевта ищутся по коду: текущие карточки или бывшие клиенты. */
export type ClientRefScope = 'active' | 'ended';

export function isClientCode(raw: unknown): raw is string {
  return typeof raw === 'string' && CLIENT_CODE_RE.test(raw);
}

/** Коды → id клиента (офлайн-карточка — -TherapyRelation.id) одним запросом и только среди
 *  связей этого терапевта: чужой и выдуманный код — одинаковый 404, права проверит операция. */
export async function resolveClientCodes(
  prisma: Pick<PrismaService, 'therapyRelation'>,
  therapistId: bigint,
  codes: readonly string[],
  scope: ClientRefScope,
): Promise<Map<string, bigint>> {
  const wanted = [...new Set(codes)];
  const rows = await prisma.therapyRelation.findMany({
    where: { urlCode: { in: wanted }, therapistId, status: scope },
    select: { id: true, clientId: true, urlCode: true },
  });
  const found = new Map(
    rows.map((r) => [r.urlCode, r.clientId ?? -BigInt(r.id)] as const),
  );
  if (wanted.some((c) => !found.has(c)))
    throw new NotFoundException('Client not found');
  return found;
}
