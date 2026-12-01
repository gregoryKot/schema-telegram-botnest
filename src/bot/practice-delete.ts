import { NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { encrypt } from '../utils/crypto';
import { deleteOwned } from '../utils/require-affected';
import { readPlan, readPractice } from './encrypted-rows';

export const DELETED_PRACTICE_TEXT = 'Практика удалена';

/** Планы хранят копию текста без ссылки на практику: стираем копии, строки
 *  планов остаются (счёт «Моего пути»), текст клиента — нет. */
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
    const plans = await tx.practicePlan.findMany({
      where: { userId, needId: row.needId },
    });
    const ids = plans
      .filter((p) => readPlan(p).practiceText === text)
      .map((p) => p.id);
    if (!ids.length) return;
    await tx.practicePlan.updateMany({
      where: { userId, id: { in: ids } },
      data: {
        practiceText: encrypt(DELETED_PRACTICE_TEXT) ?? DELETED_PRACTICE_TEXT,
      },
    });
  });
}
