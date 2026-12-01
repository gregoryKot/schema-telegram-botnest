import { NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { decryptName } from './client-name';
import { CLIENT_LEFT } from './relation-end-reason';

// «Бывший клиент» терапевта (аудит 2026-11-29, Т4; решение владельца: записи
// терапевта о клиенте хранятся бессрочно, виден он только на чтение):
// ПОСЛЕДНЯЯ связь пары (therapistId, clientId) — ended с причиной client_left.
// Новая pending/active связь после неё делает клиента снова обычным: записи
// продолжаются, данные клиента — только по тумблерам доступа (assertRelation).
// Убрал клиента терапевт (therapist_removed) — записи стёрты, «бывшего» нет.
// Офлайн-клиентов (clientId NULL) уход не касается.
export interface FormerClientSummary {
  telegramId: bigint;
  urlCode: string;
  name: string | null;
  clientAlias: string | null;
  endedAt: string | null;
}

type Rel = {
  id: number;
  createdAt: Date;
  status: string;
  endReason: string | null;
};

const ms = (d: Date) => d.getTime();

/** Последняя по создании связь пары; при равенстве времени — больший id. */
export function latestRelation<T extends Rel>(rows: T[]): T | undefined {
  return [...rows].sort(
    (a, b) => ms(b.createdAt) - ms(a.createdAt) || b.id - a.id,
  )[0];
}

export function isFormerRelation(rel: Rel | undefined): boolean {
  return rel?.status === 'ended' && rel.endReason === CLIENT_LEFT;
}

/** Связь бывшего клиента или 404: чужой терапевт и не-бывший неразличимы. */
export async function findFormerRelation(
  prisma: PrismaService,
  therapistId: bigint,
  clientId: bigint,
) {
  if (clientId < 0n) return null;
  // Порядок считается здесь, не в SQL: у пары связей единицы, а фейковая
  // Prisma e2e orderBy по двум полям не исполняет.
  const last = latestRelation(
    await prisma.therapyRelation.findMany({ where: { therapistId, clientId } }),
  );
  return last && isFormerRelation(last) ? last : null;
}

export async function assertFormerClient(
  prisma: PrismaService,
  therapistId: bigint,
  clientId: bigint,
): Promise<void> {
  if (!(await findFormerRelation(prisma, therapistId, clientId)))
    throw new NotFoundException('Former client not found');
}

export async function listFormerClients(
  prisma: PrismaService,
  therapistId: bigint,
): Promise<FormerClientSummary[]> {
  const rows = await prisma.therapyRelation.findMany({
    where: { therapistId, clientId: { not: null } },
    include: { client: { select: { id: true, firstName: true } } },
  });
  const byClient = new Map<string, typeof rows>();
  for (const r of rows) {
    const k = String(r.clientId);
    byClient.set(k, [...(byClient.get(k) ?? []), r]);
  }
  const latest = [...byClient.values()].map((g) => latestRelation(g)!);
  return latest
    .filter((r) => isFormerRelation(r) && r.client)
    .map((r) => ({
      telegramId: r.client!.id,
      urlCode: r.urlCode,
      name: r.client!.firstName,
      clientAlias: decryptName(r.clientAlias),
      endedAt: r.endedAt ? r.endedAt.toISOString() : null,
    }))
    .sort((a, b) => (b.endedAt ?? '').localeCompare(a.endedAt ?? ''));
}
