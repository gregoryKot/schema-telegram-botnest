import { PrismaService } from '../prisma/prisma.service';
import { TherapyRelationInfo } from './therapy.types';
import { therapistChatUrl } from './therapist-chat';
import { therapistName } from './therapist-name';

// Сторона «клиент» экрана «Мой терапевт»: связь пользователя с его терапевтом.
export async function clientSide(
  prisma: PrismaService,
  uid: bigint,
): Promise<TherapyRelationInfo | null> {
  const asClient = await findClientRelation(prisma, uid);
  if (!asClient) return null;
  const therapistId = asClient.therapist?.id ?? null;
  return {
    role: 'client',
    status: 'active',
    partnerName: therapistName(asClient.therapist),
    therapistChatUrl: await therapistChatUrl(prisma, therapistId),
    code: asClient.code,
    nextSession: asClient.nextSession ?? null,
    meetingDays: meetingDaysOf(asClient.meetingDays),
    conceptSharedAt: therapistId
      ? await conceptSharedAt(prisma, therapistId, uid)
      : null,
    pathShown: therapistId
      ? await pathShownToClient(prisma, therapistId, uid)
      : false,
  };
}

// Показал ли терапевт схему случая (строка «Схема случая» в «Мой терапевт»).
async function conceptSharedAt(
  prisma: PrismaService,
  therapistId: bigint,
  clientId: bigint,
): Promise<Date | null> {
  const row = await prisma.clientConceptualization.findUnique({
    where: { therapistId_clientId: { therapistId, clientId } },
    select: { sharedWithClientAt: true },
  });
  return row?.sharedWithClientAt ?? null;
}

// Показал ли терапевт путь терапии (строка «Путь терапии» в «Мой терапевт»).
async function pathShownToClient(
  prisma: PrismaService,
  therapistId: bigint,
  clientId: bigint,
): Promise<boolean> {
  const row = await prisma.therapyPath.findUnique({
    where: { therapistId_clientId: { therapistId, clientId } },
    select: { shownToClient: true },
  });
  return row?.shownToClient ?? false;
}

/**
 * Активная связь клиента с действующим терапевтом — та, что видна в «Мой
 * терапевт». Одна на «Мой терапевт» и на схему случая клиента
 * (concept-share.ts): клиент видит схему того терапевта, что и в карточке.
 */
export async function findClientRelation(prisma: PrismaService, uid: bigint) {
  const rows = await prisma.therapyRelation.findMany({
    where: { clientId: uid, status: 'active' },
    include: {
      therapist: { select: { id: true, firstName: true, role: true } },
    },
  });
  return rows.find((r) => r.therapist?.role === 'THERAPIST') ?? null;
}

// Json-колонка: доверяем только массиву дней недели 0–6 (0 = Вс), остальное
// отбрасываем — старая или битая строка не роняет экран клиента.
export function meetingDaysOf(raw: unknown): number[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter(
    (d): d is number => Number.isInteger(d) && d >= 0 && d <= 6,
  );
}
