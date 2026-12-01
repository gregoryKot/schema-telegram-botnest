import { PrismaService } from '../prisma/prisma.service';
import { TherapyRelationInfo } from './therapy.types';
import { clientSide } from './therapy-client-side';

export { findClientRelation, meetingDaysOf } from './therapy-client-side';

// Статус связи терапевт↔клиент «глазами» пользователя (экран «Мой терапевт»).
// Роль партнёра сверяется с обеих сторон. Терапевт: у вышедшего из роли
// остаются старые строки (A-3, аудит 2026-10). Клиент: бывшего терапевта здесь
// нет (backend#33) — о нём говорит former-therapist-info.ts. Клиенту — и дни
// встреч: ближайшую встречу экраны считают сами (shared upcomingSession), без
// них прошедшая nextSession висела как «следующая» (2026-10-26) — и момент,
// когда терапевт показал схему случая (`conceptSharedAt`, null — не показал).
export async function getRelationInfo(
  prisma: PrismaService,
  uid: bigint,
): Promise<TherapyRelationInfo | null> {
  const me = await prisma.user.findUnique({
    where: { id: uid },
    select: { role: true },
  });
  const asTherapist =
    me?.role === 'THERAPIST'
      ? await prisma.therapyRelation.findFirst({
          where: { therapistId: uid, status: 'active' },
          include: { client: { select: { firstName: true } } },
        })
      : null;
  const asClient = await clientSide(prisma, uid);
  if (asTherapist) {
    return {
      role: 'therapist',
      status: 'active',
      partnerName: asTherapist.client?.firstName ?? null,
      partnerId: asTherapist.clientId ?? null,
      code: asTherapist.code,
      nextSession: null,
      meetingDays: [],
      // Терапевт, который сам чей-то клиент (Т2): своя сторона — отдельным полем.
      ...(asClient ? { asClient } : {}),
    };
  }
  return asClient;
}
