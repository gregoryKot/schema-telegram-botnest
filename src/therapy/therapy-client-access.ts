import { NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { deleteNoteRevertingPlan } from './note-plan-link';
import { encryptName } from './client-name';
import { activeRelationWhere } from './relation-where';

/** 'No active relation' — доменная ошибка, контроллеры отдают 403. */
export async function assertActiveRelation(
  prisma: PrismaService,
  therapistId: bigint,
  clientId: bigint,
): Promise<void> {
  const rel = await prisma.therapyRelation.findFirst({
    where: activeRelationWhere(therapistId, clientId),
  });
  if (!rel) throw new Error('No active relation');
}

/**
 * Карточка клиента терапевта: активная связь или офлайн-карточка (clientId < 0).
 * Чужая и несуществующая — одинаковый 404 (Т9), существование не раскрывается.
 */
export async function assertClientCard(
  prisma: PrismaService,
  therapistId: bigint,
  clientId: bigint,
): Promise<void> {
  const found = await prisma.therapyRelation.findFirst({
    where:
      clientId > 0n
        ? activeRelationWhere(therapistId, clientId)
        : { id: Number(-clientId), therapistId, clientId: null },
    select: { id: true },
  });
  if (!found) throw new NotFoundException('Client not found');
}

export async function renameClientAlias(
  prisma: PrismaService,
  therapistId: bigint,
  clientId: bigint,
  alias: string,
): Promise<void> {
  const { count } = await prisma.therapyRelation.updateMany({
    where: activeRelationWhere(therapistId, clientId),
    data: { clientAlias: encryptName(alias) },
  });
  // 0 строк — связи нет (удалён, чужой, выдуман): не тихий успех.
  if (count === 0) throw new Error('No active relation');
}

/** Удаление заметки: чужая, несуществующая и заметка бывшего клиента — 404 (Т9). */
export async function deleteOwnNote(
  prisma: PrismaService,
  therapistId: bigint,
  noteId: number,
): Promise<void> {
  const note = await prisma.therapistNote.findFirst({
    where: { id: noteId, therapistId },
    select: { clientId: true },
  });
  if (!note) throw new NotFoundException('Note not found');
  await assertClientCard(prisma, therapistId, note.clientId);
  await deleteNoteRevertingPlan(prisma, therapistId, {
    id: noteId,
    clientId: note.clientId,
  });
}
