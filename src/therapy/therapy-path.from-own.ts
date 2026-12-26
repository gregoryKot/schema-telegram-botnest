import { NotFoundException } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import type { OwnTemplateBody } from './path-template.types';
import { templateView } from './path-templates.service';
import { phaseData } from './therapy-path.view';
import { encryptPlan } from './therapy-plan.view';

/** Тело личного шаблона терапевта; чужой или удалённый шаблон — 404 (до создания пути). */
export async function loadOwnTemplate(
  tx: Prisma.TransactionClient,
  therapistId: bigint,
  ownTemplateId: number,
): Promise<OwnTemplateBody> {
  const row = await tx.therapistPathTemplate.findFirst({
    where: { id: ownTemplateId, userId: therapistId },
  });
  if (!row) throw new NotFoundException('Template not found');
  return templateView(row).body;
}

/** Фазы и пункты плана из тела личного шаблона. */
export async function fillPathFromOwnTemplate(
  tx: Prisma.TransactionClient,
  args: {
    therapistId: bigint;
    clientId: bigint;
    pathId: number;
    builtAt: Date;
  },
  body: OwnTemplateBody,
): Promise<void> {
  const { therapistId, clientId, pathId, builtAt } = args;
  const last = await tx.therapyPlanItem.findFirst({
    where: { therapistId, clientId },
    orderBy: { position: 'desc' },
    select: { position: true },
  });
  let position = (last?.position ?? -1) + 1;
  for (const [index, phase] of body.phases.entries()) {
    const { id: phaseId } = await tx.therapyPathPhase.create({
      data: {
        ...phaseData(pathId, index, {
          name: phase.name,
          weeks: phase.weeks,
        }),
        createdAt: builtAt,
        updatedAt: builtAt,
      },
    });
    for (const item of phase.items) {
      await tx.therapyPlanItem.create({
        data: encryptPlan({
          therapistId,
          clientId,
          rubric: item.rubric,
          text: item.text,
          position: position++,
          sourceAddress: item.sourceAddress,
          phaseId,
          createdAt: builtAt,
          updatedAt: builtAt,
        }),
      });
    }
  }
}
