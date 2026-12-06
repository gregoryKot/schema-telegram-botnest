import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { TherapyPath } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { TherapyRelationsService } from './therapy-relations.service';
import {
  PATH_PHASES_MAX,
  type PathPhaseDraft,
  type PathPhasePatch,
  type TherapyPathView,
} from './therapy-path.types';
import {
  fillPathFromOwnTemplate,
  loadOwnTemplate,
} from './therapy-path.from-own';
import { pathView, phaseData, phasesInOrder } from './therapy-path.view';
import {
  assertDatesInOrder,
  assertPatchDates,
  phasePatchData,
} from './therapy-path.phase-patch';

export interface PathInput {
  startDate: string;
  templateId?: string | null;
  phases: PathPhaseDraft[];
  /** Личный шаблон терапевта: тогда `phases` не читаются. */
  ownTemplateId?: number | null;
}

// Путь клиента: фазы терапии со сроками, клиенту не показывается. Доступ —
// assertHasClient ('No active relation' → 403 в контроллере); по id фазы связь
// перепроверяется через её путь, чужая фаза — 404.
@Injectable()
export class TherapyPathService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly relationsService: TherapyRelationsService,
  ) {}

  async get(
    therapistId: bigint,
    clientId: bigint,
    former = false,
  ): Promise<TherapyPathView | null> {
    await this.relationsService.assertHasClient(therapistId, clientId, former);
    const path = await this.find(therapistId, clientId);
    return path && pathView(this.prisma, path);
  }

  async create(
    therapistId: bigint,
    clientId: bigint,
    input: PathInput,
  ): Promise<TherapyPathView> {
    await this.relationsService.assertHasClient(therapistId, clientId);
    return this.prisma.$transaction(async (tx) => {
      // Гонку двух созданий добивает @@unique (P2002 → 409 в фильтре Prisma).
      const taken = await tx.therapyPath.findFirst({
        where: { therapistId, clientId },
        select: { id: true },
      });
      if (taken) throw new ConflictException('Path already exists');
      const own =
        input.ownTemplateId != null
          ? await loadOwnTemplate(tx, therapistId, input.ownTemplateId)
          : null;
      const path = await tx.therapyPath.create({
        data: {
          therapistId,
          clientId,
          startDate: input.startDate,
          templateId:
            input.ownTemplateId != null ? null : (input.templateId ?? null),
        },
      });
      if (own) {
        await fillPathFromOwnTemplate(
          tx,
          { therapistId, clientId, pathId: path.id },
          own,
        );
      } else {
        for (const [position, draft] of input.phases.entries()) {
          await tx.therapyPathPhase.create({
            data: phaseData(path.id, position, draft),
          });
        }
      }
      return pathView(tx, path);
    });
  }

  async setStart(
    therapistId: bigint,
    clientId: bigint,
    startDate: string,
  ): Promise<TherapyPathView> {
    const { id } = await this.mine(therapistId, clientId);
    const path = await this.prisma.therapyPath.update({
      where: { id },
      data: { startDate },
    });
    return pathView(this.prisma, path);
  }

  /** «Показать клиенту»: фазы и «мы здесь» в его «Мой терапевт» (client-path.ts). */
  async setShown(
    therapistId: bigint,
    clientId: bigint,
    shown: boolean,
  ): Promise<TherapyPathView> {
    const { id } = await this.mine(therapistId, clientId);
    // Офлайн-клиент (отрицательный id) без аккаунта: показывать некому.
    if (clientId < 0n && shown)
      throw new BadRequestException('Offline client has no account');
    const path = await this.prisma.therapyPath.update({
      where: { id },
      data: { shownToClient: shown },
    });
    return pathView(this.prisma, path);
  }

  /** Нет пути — тоже успех: повторное удаление не ошибка. */
  async remove(therapistId: bigint, clientId: bigint): Promise<void> {
    await this.relationsService.assertHasClient(therapistId, clientId);
    const path = await this.find(therapistId, clientId);
    if (!path) return;
    // Фазы уходят каскадом, пункты плана теряют phaseId (SetNull).
    await this.prisma.therapyPath.delete({ where: { id: path.id } });
  }

  async addPhase(
    therapistId: bigint,
    clientId: bigint,
    draft: PathPhaseDraft,
  ): Promise<TherapyPathView> {
    const path = await this.mine(therapistId, clientId);
    return this.prisma.$transaction(async (tx) => {
      // Блокировка строки пути: параллельный addPhase ждёт и видит новую фазу.
      await tx.therapyPath.update({
        where: { id: path.id },
        data: { updatedAt: new Date() },
      });
      const phases = await phasesInOrder(tx, path.id);
      if (phases.length >= PATH_PHASES_MAX)
        throw new BadRequestException('Too many phases');
      const last = phases.at(-1)?.position ?? -1;
      await tx.therapyPathPhase.create({
        data: phaseData(path.id, last + 1, draft),
      });
      return pathView(tx, path);
    });
  }

  async updatePhase(
    therapistId: bigint,
    id: number,
    patch: PathPhasePatch,
  ): Promise<TherapyPathView> {
    const { phase, path } = await this.ownedPhase(therapistId, id);
    assertPatchDates(phase, patch);
    const data = phasePatchData(patch);
    await this.prisma.therapyPathPhase.update({
      where: { id: phase.id },
      data,
    });
    return pathView(this.prisma, path);
  }

  /** Закрыть фазу днём `date` и тем же днём начать следующую по position. */
  async advance(
    therapistId: bigint,
    id: number,
    date: string,
  ): Promise<TherapyPathView> {
    const { phase, path } = await this.ownedPhase(therapistId, id);
    assertDatesInOrder(phase.startedAt, date);
    return this.prisma.$transaction(async (tx) => {
      const phases = await phasesInOrder(tx, path.id);
      const next = phases[phases.findIndex((p) => p.id === phase.id) + 1];
      if (next) assertDatesInOrder(date, next.endedAt);
      await tx.therapyPathPhase.update({
        where: { id: phase.id },
        data: { endedAt: date },
      });
      if (next) {
        await tx.therapyPathPhase.update({
          where: { id: next.id },
          data: { startedAt: date },
        });
      }
      return pathView(tx, path);
    });
  }

  /** Новый порядок: ids — все фазы пути, в нужной последовательности. */
  async reorder(
    therapistId: bigint,
    clientId: bigint,
    ids: number[],
  ): Promise<TherapyPathView> {
    const path = await this.mine(therapistId, clientId);
    return this.prisma.$transaction(async (tx) => {
      const known = new Set(
        (await phasesInOrder(tx, path.id)).map((p) => p.id),
      );
      if (ids.length !== known.size || ids.some((id) => !known.has(id)))
        throw new BadRequestException('Path phases mismatch');
      for (const [position, id] of ids.entries()) {
        await tx.therapyPathPhase.update({ where: { id }, data: { position } });
      }
      return pathView(tx, path);
    });
  }

  async removePhase(therapistId: bigint, id: number): Promise<TherapyPathView> {
    const { phase, path } = await this.ownedPhase(therapistId, id);
    await this.prisma.therapyPathPhase.delete({ where: { id: phase.id } });
    return pathView(this.prisma, path);
  }

  private find(therapistId: bigint, clientId: bigint) {
    return this.prisma.therapyPath.findFirst({
      where: { therapistId, clientId },
    });
  }

  // Путь своего клиента; пути ещё нет — 404.
  private async mine(therapistId: bigint, clientId: bigint) {
    await this.relationsService.assertHasClient(therapistId, clientId);
    const path = await this.find(therapistId, clientId);
    if (!path) throw new NotFoundException('Path not found');
    return path;
  }

  // Фаза → путь этого терапевта → текущий клиент; иначе 404, без различий.
  private async ownedPhase(therapistId: bigint, id: number) {
    const phase = await this.prisma.therapyPathPhase.findFirst({
      where: { id },
      select: { id: true, pathId: true, startedAt: true, endedAt: true },
    });
    const path: TherapyPath | null = phase
      ? await this.prisma.therapyPath.findFirst({
          where: { id: phase.pathId, therapistId },
        })
      : null;
    if (!phase || !path) throw new NotFoundException('Phase not found');
    try {
      await this.relationsService.assertHasClient(therapistId, path.clientId);
    } catch (e: unknown) {
      if (e instanceof Error && e.message === 'No active relation')
        throw new NotFoundException('Phase not found');
      throw e;
    }
    return { phase, path };
  }
}
