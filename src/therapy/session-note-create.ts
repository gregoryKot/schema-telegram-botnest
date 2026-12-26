import { PrismaService } from '../prisma/prisma.service';
import { encrypt, encryptJson } from '../utils/crypto';
import type { SessionWorkItem } from './session-work';
import { withoutPairIds } from './pair-ids';
import { applyPlanMarks, markPlanItems } from './note-plan-mark';
import type { NotePlanTechnique } from './note-plan-techniques';

export interface NewSessionNote {
  date: string;
  text: string;
  work?: SessionWorkItem[];
  planItemIds?: number[];
  donePlanItemIds?: number[];
  planTechniques?: NotePlanTechnique[];
}

/** Запись итогов; ответ — открытым текстом. Отмеченные сделанными пункты и техники записи становятся «done», прочие из «planned» — «active». */
export async function createSessionNote(
  prisma: PrismaService,
  therapistId: bigint,
  clientId: bigint,
  body: NewSessionNote,
) {
  const work = body.work ?? [];
  const pair = { therapistId, clientId };
  const note = await prisma.$transaction(async (tx) => {
    const { planItemIds, activated, completed, fromWork } = await markPlanItems(
      tx,
      pair,
      body,
    );
    const at = new Date();
    const created = await tx.therapistNote.create({
      data: {
        therapistId,
        clientId,
        date: body.date,
        text: encrypt(body.text) ?? body.text,
        planItemIds,
        activatedPlanItemIds: activated,
        createdPlanItemIds: fromWork,
        completedPlanItemIds: completed,
        createdAt: at,
        // Пункты — шифротекст-строка в Json-колонке, как связи концептуализации; нет пунктов — [].
        ...(work.length > 0 && {
          work: encryptJson(work) ?? JSON.stringify(work),
        }),
      },
    });
    await applyPlanMarks(tx, pair, { activated, completed }, at);
    return created;
  });
  return withoutPairIds({ ...note, text: body.text, work });
}
