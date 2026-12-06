// Путь клиента глазами клиента (#1522): терапевт включает показ тумблером в «Плане работы», клиент видит
// названия фаз по порядку и «мы здесь» в «Мой терапевт». Пункты плана, статусы, цели, заметки и даты —
// рабочее терапевта, в выдачу не попадают (белый список — clientPathView). Показ выключен — null (404).
import type { TherapyPath, TherapyPathPhase } from '@prisma/client';
import type { PrismaService } from '../prisma/prisma.service';
import { decryptRecord } from '../utils/crypto-record';
import { findClientRelation } from './therapy-client-side';
import { PATH_PHASE_SCHEMA, phasesInOrder } from './therapy-path.view';
import type { ClientPathView } from './therapy-path.types';

const DAY_MS = 86_400_000;

/** Календарный день `YYYY-MM-DD` по UTC (правило №25). */
export const utcToday = (now = new Date()): string =>
  now.toISOString().slice(0, 10);

type PhaseMarks = Pick<
  TherapyPathPhase,
  'name' | 'weeks' | 'startedAt' | 'endedAt'
>;

/** Белый список: имена фаз, идущая фаза (последняя начатая и не законченная), неделя от старта и срок. */
export function clientPathView(
  startDate: string,
  phases: readonly PhaseMarks[],
  today: string,
): ClientPathView {
  let current = -1;
  for (let i = phases.length - 1; i >= 0 && current < 0; i -= 1)
    if (phases[i].startedAt != null && phases[i].endedAt == null) current = i;
  const days = Math.round(
    (Date.parse(`${today}T00:00:00Z`) - Date.parse(`${startDate}T00:00:00Z`)) /
      DAY_MS,
  );
  const known = phases.length > 0 && phases.every((p) => p.weeks != null);
  return {
    phases: phases.map((p) => p.name),
    current,
    week: Number.isFinite(days) && days >= 0 ? Math.floor(days / 7) + 1 : null,
    weeks: known ? phases.reduce((n, p) => n + (p.weeks ?? 0), 0) : null,
  };
}

/** Путь, который терапевт из «Мой терапевт» показал клиенту `clientId`; иначе null. */
async function shownPath(
  prisma: PrismaService,
  clientId: bigint,
): Promise<TherapyPath | null> {
  const relation = await findClientRelation(prisma, clientId);
  const therapistId = relation?.therapist?.id;
  if (!therapistId) return null;
  const path = await prisma.therapyPath.findUnique({
    where: { therapistId_clientId: { therapistId, clientId } },
  });
  return path?.shownToClient ? path : null;
}

export async function findClientPath(
  prisma: PrismaService,
  clientId: bigint,
  today = utcToday(),
): Promise<ClientPathView | null> {
  const path = await shownPath(prisma, clientId);
  if (!path) return null;
  const rows = await phasesInOrder(prisma, path.id);
  const phases = rows.map((r) => decryptRecord(r, PATH_PHASE_SCHEMA));
  return clientPathView(path.startDate, phases, today);
}
