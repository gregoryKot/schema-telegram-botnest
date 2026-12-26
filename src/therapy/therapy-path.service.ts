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
import {
  dropBuiltPath,
  seedItems,
  startAt,
  type PathSeedItem,
} from './therapy-path.build';
import {
  pathView,
  touchPath,
  phaseData,
  phasesInOrder,
} from './therapy-path.view';
import {
  assertDatesInOrder,
  assertPatchDates,
  phasePatchData,
} from './therapy-path.phase-patch';
import { assertPhaseOrder, reopenChanges } from './therapy-path.progress';
import { NoActiveRelationError } from './therapy-errors';

export interface PathInput {
  startDate: string;
  templateId?: string | null;
  phases: PathPhaseDraft[];
  /** Личный шаблон терапевта: тогда `phases` не читаются. */
  ownTemplateId?: number | null;
  /** Индекс идущей фазы: фазы до неё пройдены; нет — ни одна не начата. */
  startPhase?: number;
  /** Первые дела идущей фазы «на сессию». */
  items?: PathSeedItem[];
  /** Заменить только что собранный путь. */
  replace?: boolean;
}

// Путь клиента: фазы со сроками, клиенту не показывается. Доступ — assertHasClient;
// по id фазы связь перепроверяется через её путь, чужая фаза — 404.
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
    if (input.items?.length && input.startPhase == null)
      throw new BadRequestException('Items need a started phase');
    return this.prisma.$transaction(async (tx) => {
      const pair = { therapistId, clientId };
      if (input.replace) await dropBuiltPath(tx, pair);
      const builtAt = new Date();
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
          createdAt: builtAt,
          updatedAt: builtAt,
        },
      });
      if (own) {
        await fillPathFromOwnTemplate(
          tx,
          { ...pair, pathId: path.id, builtAt },
          own,
        );
      } else {
        for (const [position, draft] of input.phases.entries()) {
          await tx.therapyPathPhase.create({
            data: {
              ...phaseData(path.id, position, draft),
              createdAt: builtAt,
              updatedAt: builtAt,
            },
          });
        }
      }
      const { startPhase, startDate, items } = input;
      if (startPhase != null) {
        const at = await startAt(tx, path.id, startPhase, startDate, builtAt);
        if (items?.length) {
          if (at === null) throw new BadRequestException('No such phase');
          await seedItems(tx, pair, at, items, builtAt);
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
    const mine = await this.mine(therapistId, clientId);
    const path = await touchPath(this.prisma, mine, { startDate });
    return pathView(this.prisma, path);
  }

  /** «Показать клиенту»: фазы и «мы здесь» в его «Мой терапевт» (client-path.ts). */
  async setShown(
    therapistId: bigint,
    clientId: bigint,
    shown: boolean,
  ): Promise<TherapyPathView> {
    const mine = await this.mine(therapistId, clientId);
    // Офлайн-клиент (отрицательный id) без аккаунта: показывать некому.
    if (clientId < 0n && shown)
      throw new BadRequestException('Offline client has no account');
    const path = await touchPath(this.prisma, mine, { shownToClient: shown });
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
      const touched = await touchPath(tx, path);
      const phases = await phasesInOrder(tx, path.id);
      if (phases.length >= PATH_PHASES_MAX)
        throw new BadRequestException('Too many phases');
      const last = phases.at(-1)?.position ?? -1;
      await tx.therapyPathPhase.create({
        data: phaseData(path.id, last + 1, draft),
      });
      return pathView(tx, touched);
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
    return pathView(this.prisma, await touchPath(this.prisma, path));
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
      return pathView(tx, await touchPath(tx, path));
    });
  }

  /** Зеркало advance: пройденная фаза снова идёт, следующая снова впереди; критерии и пункты прежние. */
  async reopen(therapistId: bigint, id: number): Promise<TherapyPathView> {
    const { phase, path } = await this.ownedPhase(therapistId, id);
    return this.prisma.$transaction(async (tx) => {
      const phases = await phasesInOrder(tx, path.id);
      const { startedAt, clearStartIds } = reopenChanges(phases, phase.id);
      await tx.therapyPathPhase.update({
        where: { id: phase.id },
        data: { startedAt, endedAt: null },
      });
      for (const next of clearStartIds)
        await tx.therapyPathPhase.update({
          where: { id: next },
          data: { startedAt: null },
        });
      // Переход отменён — и то, что стояло «на сессию» из этих фаз, снова намечено.
      if (clearStartIds.length > 0)
        await tx.therapyPlanItem.updateMany({
          where: {
            therapistId,
            clientId: path.clientId,
            phaseId: { in: clearStartIds },
            status: 'active',
          },
          data: { status: 'planned' },
        });
      return pathView(tx, await touchPath(tx, path));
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
      assertPhaseOrder(await phasesInOrder(tx, path.id), ids);
      for (const [position, id] of ids.entries()) {
        await tx.therapyPathPhase.update({ where: { id }, data: { position } });
      }
      return pathView(tx, await touchPath(tx, path));
    });
  }

  async removePhase(therapistId: bigint, id: number): Promise<TherapyPathView> {
    const { phase, path } = await this.ownedPhase(therapistId, id);
    await this.prisma.therapyPathPhase.delete({ where: { id: phase.id } });
    return pathView(this.prisma, await touchPath(this.prisma, path));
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
      if (e instanceof NoActiveRelationError)
        throw new NotFoundException('Phase not found');
      throw e;
    }
    return { phase, path };
  }
}
