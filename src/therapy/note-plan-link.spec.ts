// Заметки сессий ↔ пункты плана: создание → удаление возвращает пункты как были,
// удаление пункта чистит id в заметках, чтение отсекает удалённые.
import { PrismaService } from '../prisma/prisma.service';
import { findNotePlanWork } from './note-plan-work';
import { createSessionNote } from './session-note-create';
import { deleteOwnNote } from './therapy-client-access';
import { updatePlanRow } from './therapy-plan.update';
import { removePlanItemWithTask } from './therapy-plan.remove';
import { encryptPayload } from '../notification/notification-payload.crypto';

const T = 100n;
const C = 555n;

type Item = {
  id: number;
  therapistId: bigint;
  clientId: bigint;
  status: string;
};
type Note = {
  id: number;
  therapistId: bigint;
  clientId: bigint;
  date: string;
  planItemIds: number[];
  activatedPlanItemIds: number[];
  createdPlanItemIds: number[];
  completedPlanItemIds: number[];
};

function setup(statuses: Record<number, string>) {
  const items: Item[] = Object.entries(statuses).map(([id, status]) => ({
    id: Number(id),
    therapistId: T,
    clientId: C,
    status,
  }));
  const notes: Note[] = [];
  let seq = 0;
  const inScope = (r: { therapistId: bigint; clientId: bigint }, w: any) =>
    r.therapistId === w.therapistId && r.clientId === w.clientId;
  const pick = (w: any) =>
    items.filter(
      (r) =>
        w.id.in.includes(r.id) &&
        inScope(r, w) &&
        (!w.status ||
          (w.status.in?.includes(r.status) ?? r.status === w.status)),
    );
  const prisma: any = {
    $transaction: (fn: (tx: unknown) => unknown) => fn(prisma),
    therapyRelation: { findFirst: async () => ({ id: 1 }) },
    userTask: { deleteMany: async () => ({ count: 0 }) },
    therapyPlanItem: {
      findMany: async ({ where }: any) => pick(where),
      updateMany: async ({ where, data }: any) => {
        const hit = pick(where);
        hit.forEach((r) => Object.assign(r, data));
        return { count: hit.length };
      },
      update: async ({ where, data }: any) =>
        Object.assign(
          items.find((r) => r.id === where.id)!,
          data,
        ),
      delete: async ({ where }: any) => {
        items.splice(
          items.findIndex((r) => r.id === where.id),
          1,
        );
      },
    },
    therapistNote: {
      create: async ({ data }: any) => {
        const n = { id: ++seq, ...data };
        notes.push(n);
        return n;
      },
      findFirst: async ({ where: w }: any) =>
        notes.find((n) => n.id === w.id && n.therapistId === w.therapistId) ??
        null,
      findMany: async ({ where: w }: any) =>
        notes.filter((n) => {
          if (!inScope(n, w)) return false;
          if (w.planItemIds?.hasSome)
            return n.planItemIds.some((x) => w.planItemIds.hasSome.includes(x));
          if (w.OR) {
            return w.OR.some((c: Record<string, { has: number }>) =>
              Object.entries(c).some(([field, { has }]) =>
                (n as any)[field]?.includes(has),
              ),
            );
          }
          return true;
        }),
      update: async ({ where, data }: any) => {
        Object.assign(
          notes.find((n) => n.id === where.id)!,
          data,
        );
      },
      deleteMany: async ({ where: w }: any) => {
        const i = notes.findIndex(
          (n) => n.id === w.id && n.therapistId === w.therapistId,
        );
        if (i >= 0) notes.splice(i, 1);
        return { count: i >= 0 ? 1 : 0 };
      },
    },
  };
  const p = prisma as PrismaService;
  const status = () => Object.fromEntries(items.map((r) => [r.id, r.status]));
  const add = (planItemIds: number[], date = '2026-01-05') =>
    createSessionNote(p, T, C, { date, text: 'x', planItemIds });
  const finish = (donePlanItemIds: number[], date = '2026-01-05') =>
    createSessionNote(p, T, C, { date, text: '', donePlanItemIds });
  return { p, notes, items, status, add, finish };
}

describe('удаление записи сессии возвращает пункты плана', () => {
  it('создал → удалил: пункты как до записи; в работе до неё и done не трогаются', async () => {
    const { p, status, add } = setup({ 1: 'planned', 2: 'active', 3: 'done' });
    const before = status();
    const note = await add([1, 2, 3]);
    expect(status()).toEqual({ 1: 'active', 2: 'active', 3: 'done' });
    await deleteOwnNote(p, T, note.id);
    expect(status()).toEqual(before);
  });

  it('пункт, отмеченный в другой записи, остаётся в работе', async () => {
    const { p, status, add } = setup({ 1: 'planned', 2: 'planned' });
    const first = await add([1, 2]);
    await add([1], '2026-01-12');
    await deleteOwnNote(p, T, first.id);
    expect(status()).toEqual({ 1: 'active', 2: 'planned' });
  });

  it('удалил первую при живой второй — в работе; удалил и вторую — откат', async () => {
    const { p, status, add } = setup({ 1: 'planned' });
    const first = await add([1]);
    const second = await add([1], '2026-01-12');
    await deleteOwnNote(p, T, first.id);
    expect(status()).toEqual({ 1: 'active' });
    await deleteOwnNote(p, T, second.id);
    expect(status()).toEqual({ 1: 'planned' });
  });

  it('удалил вторую, затем первую — откат после последней', async () => {
    const { p, status, add } = setup({ 1: 'planned' });
    const first = await add([1]);
    const second = await add([1], '2026-01-12');
    await deleteOwnNote(p, T, second.id);
    expect(status()).toEqual({ 1: 'active' });
    await deleteOwnNote(p, T, first.id);
    expect(status()).toEqual({ 1: 'planned' });
  });

  it('терапевт сменил статус после активации — последняя запись его не трогает', async () => {
    const { p, items, status, add } = setup({ 1: 'planned' });
    const first = await add([1]);
    const second = await add([1], '2026-01-12');
    await deleteOwnNote(p, T, first.id);
    items[0].status = 'postponed';
    await deleteOwnNote(p, T, second.id);
    expect(status()).toEqual({ 1: 'postponed' });
  });

  it('пункт, который за это время стал done, не откатывается', async () => {
    const { p, items, status, add } = setup({ 1: 'planned' });
    const note = await add([1]);
    items[0].status = 'done';
    await deleteOwnNote(p, T, note.id);
    expect(status()).toEqual({ 1: 'done' });
  });
});

describe('отмеченное сделанным в записи', () => {
  it('отметил → удалил запись: пункты как до неё', async () => {
    const start = { 1: 'active', 2: 'planned', 3: 'done' };
    const { p, status, finish } = setup(start);
    const note = await finish([1, 2, 3]);
    expect(status()).toEqual({ 1: 'done', 2: 'done', 3: 'done' });
    await deleteOwnNote(p, T, note.id);
    expect(status()).toEqual(start);
  });

  it('отмечен и в другой записи — сделан, пока жива хоть одна', async () => {
    const { p, status, finish } = setup({ 1: 'active' });
    const first = await finish([1]);
    const second = await finish([1], '2026-01-12');
    await deleteOwnNote(p, T, first.id);
    expect(status()).toEqual({ 1: 'done' });
    await deleteOwnNote(p, T, second.id);
    expect(status()).toEqual({ 1: 'active' });
  });

  it('ранняя запись «работали над» сделанным не держит: удаление отметившей снимает отметку', async () => {
    const { p, status, add, finish } = setup({ 1: 'planned' });
    const worked = await add([1]);
    const finished = await finish([1], '2026-01-12');
    await deleteOwnNote(p, T, finished.id);
    expect(status()).toEqual({ 1: 'active' });
    await deleteOwnNote(p, T, worked.id);
    expect(status()).toEqual({ 1: 'planned' });
  });

  it('человек снял отметку и поставил сам — удаление записи её не трогает', async () => {
    const { p, items, status, finish } = setup({ 1: 'active' });
    const note = await finish([1]);
    const set = (to: string) =>
      updatePlanRow(p, T, items[0] as never, { status: to as never });
    await set('active');
    await set('done');
    await deleteOwnNote(p, T, note.id);
    expect(status()).toEqual({ 1: 'done' });
  });

  it('неотмеченное остаётся на листе', async () => {
    const { status, finish } = setup({ 1: 'active', 2: 'active' });
    await finish([1]);
    expect(status()).toEqual({ 1: 'done', 2: 'active' });
  });
});

describe('удаление пункта плана чистит заметки', () => {
  it('id уходит из planItemIds и activatedPlanItemIds; чтение не отдаёт удалённое', async () => {
    const { p, notes, add } = setup({ 1: 'planned', 2: 'planned' });
    await add([1, 2]);
    await removePlanItemWithTask(p, T, { id: 1, clientId: C, taskId: null });
    expect(notes[0].planItemIds).toEqual([2]);
    expect(notes[0].activatedPlanItemIds).toEqual([2]);
    // Устаревшая запись, где id остался (данные до чистки): чтение его отсекает.
    notes[0].planItemIds = [1, 2];
    const { entries } = await findNotePlanWork(p, T, C);
    expect(entries[0].planItemIds).toEqual([2]);
  });

  it('запись, где остались только удалённые пункты, из журнала уходит', async () => {
    const { p, add } = setup({ 1: 'planned' });
    await add([1]);
    await removePlanItemWithTask(p, T, { id: 1, clientId: C, taskId: null });
    expect((await findNotePlanWork(p, T, C)).entries).toEqual([]);
  });

  it('с заданием: стоящее уведомление о нём снимается (№31)', async () => {
    const { p } = setup({ 1: 'planned' });
    const row = { id: 9, payload: encryptPayload({ taskId: 5 }) };
    p.scheduledNotification = {
      findMany: jest.fn().mockResolvedValue([row]),
      updateMany: jest.fn().mockResolvedValue({ count: 1 }),
    };
    await removePlanItemWithTask(p, T, { id: 1, clientId: C, taskId: 5 });
    expect(p.scheduledNotification.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ id: { in: [9] } }),
      }),
    );
  });
});
