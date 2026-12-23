import { PrismaService } from '../prisma/prisma.service';
import { decryptName } from './client-name';
import { activeRelationWhere } from './relation-where';
import {
  createTherapyInvite,
  inviteLinks,
  type InviteLinks,
  liveInvitesWhere,
} from './therapy-invite';
import { NoActiveRelationError } from './therapy-errors';

// Приглашение из карточки офлайн-клиента: в отличие от POST /invite (новый код
// каждый раз) повторный тап возвращает живой код. created — писать ли событие.
export async function createInviteFromCard(
  prisma: PrismaService,
  therapistId: bigint,
  cid: bigint,
): Promise<{ code: string; created: boolean } & InviteLinks> {
  const card =
    cid < 0n
      ? await prisma.therapyRelation.findFirst({
          where: activeRelationWhere(therapistId, cid),
        })
      : null;
  if (!card || card.virtualClientName == null)
    throw new NoActiveRelationError();
  const live = await prisma.therapyRelation.findFirst({
    where: { ...liveInvitesWhere(therapistId), attachToId: card.id },
    orderBy: { createdAt: 'desc' },
  });
  if (live)
    return { code: live.code, ...inviteLinks(live.code), created: false };
  const made = await createTherapyInvite(
    prisma,
    therapistId,
    decryptName(card.virtualClientName) ?? undefined,
    card.id,
  );
  return { ...made, created: true };
}
