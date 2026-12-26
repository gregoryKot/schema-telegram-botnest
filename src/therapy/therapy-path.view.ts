import type { Prisma, TherapyPath, TherapyPathPhase } from '@prisma/client';
import {
  decryptRecord,
  encryptRecord,
  type EncryptSchema,
} from '../utils/crypto-record';
import type {
  PathPhaseDraft,
  PathPhaseView,
  TherapyPathView,
} from './therapy-path.types';

export const PATH_PHASE_SCHEMA: EncryptSchema = {
  strings: ['name', 'goal', 'note'],
  model: 'TherapyPathPhase',
};

type PathReader = Pick<Prisma.TransactionClient, 'therapyPathPhase'>;

const numbers = (value: unknown): number[] =>
  Array.isArray(value)
    ? value.filter((n): n is number => Number.isInteger(n))
    : [];

function phaseView(row: TherapyPathPhase): PathPhaseView {
  const r = decryptRecord(row, PATH_PHASE_SCHEMA);
  return {
    id: r.id,
    position: r.position,
    name: r.name,
    goal: r.goal,
    weeks: r.weeks,
    templatePhaseId: r.templatePhaseId,
    startedAt: r.startedAt,
    endedAt: r.endedAt,
    criteriaDone: numbers(r.criteriaDone),
    note: r.note,
  };
}

export function phasesInOrder(db: PathReader, pathId: number) {
  return db.therapyPathPhase.findMany({
    where: { pathId },
    orderBy: [{ position: 'asc' }, { id: 'asc' }],
  });
}

// Одна сборка на все ответы: каждая ручка отдаёт путь целиком.
export async function pathView(
  db: PathReader,
  path: TherapyPath,
): Promise<TherapyPathView> {
  const phases = await phasesInOrder(db, path.id);
  return {
    id: path.id,
    startDate: path.startDate,
    templateId: path.templateId,
    shownToClient: path.shownToClient,
    phases: phases.map(phaseView),
    createdAt: path.createdAt.toISOString(),
    updatedAt: path.updatedAt.toISOString(),
    replaceable: replaceable(path, phases),
  };
}

/** Путь ровно такой, каким его создала сборка: не правили, не вели, клиенту не показывали. */
function replaceable(path: TherapyPath, phases: TherapyPathPhase[]): boolean {
  const built = path.createdAt.getTime();
  const same = (row: { createdAt: Date; updatedAt: Date }) =>
    row.createdAt.getTime() === built && row.updatedAt.getTime() === built;
  return !path.shownToClient && same(path) && phases.every(same);
}

/** Правка пути или его фаз: путь больше не заменяется одной ссылкой. */
export function touchPath(
  db: Pick<Prisma.TransactionClient, 'therapyPath'>,
  path: TherapyPath,
  data: { startDate?: string; shownToClient?: boolean } = {},
) {
  const updatedAt = new Date(
    Math.max(Date.now(), path.createdAt.getTime() + 1),
  );
  return db.therapyPath.update({
    where: { id: path.id },
    data: { ...data, updatedAt },
  });
}

/** Строка фазы к записи: текст шифруется. */
export function phaseData(pathId: number, position: number, d: PathPhaseDraft) {
  return encryptRecord(
    {
      pathId,
      position,
      name: d.name,
      goal: d.goal ?? null,
      weeks: d.weeks ?? null,
      templatePhaseId: d.templatePhaseId ?? null,
    },
    PATH_PHASE_SCHEMA,
  );
}
