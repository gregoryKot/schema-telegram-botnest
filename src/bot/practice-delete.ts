import { NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { encrypt } from '../utils/crypto';
import { deleteOwned } from '../utils/require-affected';
import { readPlan, readPractice } from './encrypted-rows';

export const DELETED_PRACTICE_TEXT = 'Практика удалена';

/** Планы хранят копию текста без ссылки на практику: стираем копии (строки
 *  остаются для счёта «Моего пути»), если нет живого двойника с тем же текстом. */
export async function deletePracticeAndScrubPlans(
  prisma: PrismaService,
  userId: bigint,
  id: number,
) {
  const row = await prisma.userPractice.findFirst({ where: { id, userId } });
  if (!row) throw new NotFoundException('Entry');
  const text = readPractice(row).text;
  await prisma.$transaction(async (tx) => {
    await deleteOwned(tx.userPractice, id, userId);
    const same = { where: { userId, needId: row.needId } };
    const twins = await tx.userPractice.findMany(same);
    if (twins.some((p) => readPractice(p).text === text)) return;
    const plans = await tx.practicePlan.findMany(same);
    const ids = plans
      .filter((p) => readPlan(p).practiceText === text)
      .map((p) => p.id);
    await tx.practicePlan.updateMany({
      where: { userId, id: { in: ids } },
      data: {
        practiceText: encrypt(DELETED_PRACTICE_TEXT) ?? DELETED_PRACTICE_TEXT,
      },
    });
  });
}
