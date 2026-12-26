import { PrismaService } from '../prisma/prisma.service';
import { encrypt, encryptJson } from '../utils/crypto';
import type { SessionWorkItem } from './session-work';
import { withoutPairIds } from './pair-ids';
import { activatePlanItems, markPlanItems } from './note-plan-mark';
import type { NotePlanTechnique } from './note-plan-techniques';

export interface NewSessionNote {
  date: string;
  text: string;
  work?: SessionWorkItem[];
  planItemIds?: number[];
  planTechniques?: NotePlanTechnique[];
}

/** Запись итогов; ответ — открытым текстом. Отмеченные «planned» пункты плана становятся «active», техники записи попадают в план там же. */
export async function createSessionNote(
  prisma: PrismaService,
  therapistId: bigint,
  clientId: bigint,
  body: NewSessionNote,
) {
  const work = body.work ?? [];
  const pair = { therapistId, clientId };
  const note = await prisma.$transaction(async (tx) => {
    const { planItemIds, activated, fromWork } = await markPlanItems(
      tx,
      pair,
      body,
    );
    const created = await tx.therapistNote.create({
      data: {
        therapistId,
        clientId,
        date: body.date,
        text: encrypt(body.text) ?? body.text,
        planItemIds,
        activatedPlanItemIds: activated,
        createdPlanItemIds: fromWork,
        // Пункты — шифротекст-строка в Json-колонке, как связи концептуализации; нет пунктов — [].
        ...(work.length > 0 && {
          work: encryptJson(work) ?? JSON.stringify(work),
        }),
      },
    });
    await activatePlanItems(tx, pair, activated);
    return created;
  });
  return withoutPairIds({ ...note, text: body.text, work });
}
