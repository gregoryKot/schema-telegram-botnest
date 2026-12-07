import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import type { TherapistPathTemplate } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import {
  decryptRecord,
  encryptRecord,
  type EncryptSchema,
} from '../utils/crypto-record';
import { TherapyRelationsService } from './therapy-relations.service';
import { PATH_PHASE_SCHEMA, phasesInOrder } from './therapy-path.view';
import { toView as planItemView } from './therapy-plan.view';
import { OWN_TEMPLATES_MAX } from './path-template.types';
import type { OwnTemplateBody, OwnTemplateView } from './path-template.types';

export const PATH_TEMPLATE_SCHEMA: EncryptSchema = {
  strings: ['name', 'body'],
  model: 'TherapistPathTemplate',
};

const logger = new Logger('PathTemplates');
const EMPTY: OwnTemplateBody = { v: 1, phases: [] };

export function templateView(row: TherapistPathTemplate): OwnTemplateView {
  const r = decryptRecord(row, PATH_TEMPLATE_SCHEMA);
  let body = EMPTY;
  try {
    const parsed = JSON.parse(r.body) as OwnTemplateBody;
    if (parsed?.v === 1 && Array.isArray(parsed.phases)) body = parsed;
  } catch (e) {
    logger.warn(`Нечитаемое тело шаблона пути ${r.id}: ${String(e)}`);
  }
  return {
    id: r.id,
    name: r.name,
    body,
    createdAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
  };
}

// Личные шаблоны пути терапевта. Структуру из пути собирает сервер сам: только
// названия фаз, сроки и пункты плана фаз — ни заметок, ни целей, ни дат, ни статусов.
@Injectable()
export class PathTemplatesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly relationsService: TherapyRelationsService,
  ) {}

  async list(userId: bigint): Promise<OwnTemplateView[]> {
    const rows = await this.prisma.therapistPathTemplate.findMany({
      where: { userId },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    });
    return rows.map(templateView);
  }

  async createFromPath(
    userId: bigint,
    clientId: bigint,
    name: string,
  ): Promise<OwnTemplateView> {
    await this.relationsService.assertHasClient(userId, clientId);
    const path = await this.prisma.therapyPath.findFirst({
      where: { therapistId: userId, clientId },
    });
    if (!path) throw new NotFoundException('Path not found');
    if (
      (await this.prisma.therapistPathTemplate.count({ where: { userId } })) >=
      OWN_TEMPLATES_MAX
    )
      throw new BadRequestException('Too many templates');
    const body = await this.buildBody(userId, clientId, path.id);
    const row = await this.prisma.therapistPathTemplate.create({
      data: encryptRecord(
        { userId, name, body: JSON.stringify(body) },
        PATH_TEMPLATE_SCHEMA,
      ),
    });
    return templateView(row);
  }

  async rename(
    userId: bigint,
    id: number,
    name: string,
  ): Promise<OwnTemplateView> {
    const { count } = await this.prisma.therapistPathTemplate.updateMany({
      where: { id, userId },
      data: encryptRecord({ name }, PATH_TEMPLATE_SCHEMA),
    });
    if (!count) throw new NotFoundException('Template not found');
    const row = await this.prisma.therapistPathTemplate.findFirst({
      where: { id, userId },
    });
    if (!row) throw new NotFoundException('Template not found');
    return templateView(row);
  }

  async remove(userId: bigint, id: number): Promise<void> {
    const { count } = await this.prisma.therapistPathTemplate.deleteMany({
      where: { id, userId },
    });
    if (!count) throw new NotFoundException('Template not found');
  }

  private async buildBody(
    therapistId: bigint,
    clientId: bigint,
    pathId: number,
  ): Promise<OwnTemplateBody> {
    const phases = await phasesInOrder(this.prisma, pathId);
    const out: OwnTemplateBody['phases'] = [];
    for (const phase of phases) {
      const { name } = decryptRecord(phase, PATH_PHASE_SCHEMA);
      const items = await this.prisma.therapyPlanItem.findMany({
        where: { therapistId, clientId, phaseId: phase.id },
        orderBy: [{ position: 'asc' }, { id: 'asc' }],
      });
      out.push({
        name,
        weeks: phase.weeks,
        items: items.map((i) => {
          const r = planItemView(i);
          return {
            rubric: r.rubric,
            text: r.text,
            sourceAddress: r.sourceAddress,
          };
        }),
      });
    }
    return { v: 1, phases: out };
  }
}
