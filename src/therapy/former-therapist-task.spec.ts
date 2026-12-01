// Шов К5 #1973: бывший терапевт выдал → клиент убрал → нигде нет.
import type { PrismaService } from '../prisma/prisma.service';
import {
  formerTherapistIds,
  removeFormerTherapistTask,
} from './former-therapist-task';

const CLIENT = 500n;
const GONE = 10n; // отказался от роли
const LIVE = 11n; // действующий терапевт
const STRANGER = 501n;

function setup() {
  const tasks = [
    { id: 1, userId: CLIENT, assignedBy: GONE },
    { id: 2, userId: CLIENT, assignedBy: LIVE },
    { id: 3, userId: CLIENT, assignedBy: null },
    { id: 4, userId: STRANGER, assignedBy: GONE },
  ];
  const rels = [
    { therapistId: GONE, clientId: CLIENT, status: 'ended' },
    { therapistId: LIVE, clientId: CLIENT, status: 'active' },
  ];
  const where = (w: Record<string, unknown>) => (r: object) =>
    Object.entries(w).every(([k, v]) =>
      v && typeof v === 'object' && 'in' in v
        ? (v.in as unknown[]).includes((r as Record<string, unknown>)[k])
        : (r as Record<string, unknown>)[k] === v,
    );
  const prisma = {
    therapyRelation: {
      count: ({ where: w }: { where: Record<string, unknown> }) =>
        Promise.resolve(rels.filter(where(w)).length),
    },
    userTask: {
      findFirst: ({ where: w }: { where: Record<string, unknown> }) =>
        Promise.resolve(tasks.find(where(w)) ?? null),
      deleteMany: ({ where: w }: { where: Record<string, unknown> }) => {
        const gone = tasks.filter(where(w));
        gone.forEach((t) => tasks.splice(tasks.indexOf(t), 1));
        return Promise.resolve({ count: gone.length });
      },
    },
  } as unknown as PrismaService;
  return { prisma, tasks };
}

describe('задания бывшего терапевта', () => {
  it('убрал — задания нет нигде, остальные на месте', async () => {
    const { prisma, tasks } = setup();
    expect(await removeFormerTherapistTask(prisma, CLIENT, 1)).toBe(true);
    expect(tasks.map((t) => t.id)).toEqual([2, 3, 4]);
    expect(await removeFormerTherapistTask(prisma, CLIENT, 1)).toBe(false);
  });

  it('живого терапевта, свою цель и чужое задание не трогает', async () => {
    const { prisma, tasks } = setup();
    for (const id of [2, 3, 4, 99])
      expect(await removeFormerTherapistTask(prisma, CLIENT, id)).toBe(false);
    expect(tasks).toHaveLength(4);
  });

  it('помечает бывших терапевтов', async () => {
    const { prisma } = setup();
    const ids = await formerTherapistIds(prisma, CLIENT, [GONE, LIVE, null]);
    expect([...ids]).toEqual([GONE]);
  });
});
