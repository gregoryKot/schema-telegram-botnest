// Техника из «Что делали» → пункт плана в идущей фазе; удаление заметки убирает созданное.
process.env.ENCRYPTION_KEY = 'ab'.repeat(32);

import type { PrismaService } from '../prisma/prisma.service';
import { createSessionNote } from './session-note-create';
import { deleteNoteRevertingPlan } from './note-plan-link';
import { dropPlanItemFromNotes } from './note-plan-drop';
import { updatePlanRow } from './therapy-plan.update';
import { toView } from './therapy-plan.view';

const T = 100n;
const C = 555n;
const chair = {
  text: 'Работа со стульями',
  sourceAddress: 'technique:chairwork/summary',
  rubric: 'session',
};

type Row = Record<string, any>;

const match = (row: Row, where: Row): boolean =>
  Object.entries(where).every(([key, want]) => {
    if (key === 'OR') return (want as Row[]).some((w) => match(row, w));
    const have = row[key];
    if (want === null || typeof want !== 'object') return have === want;
    if (want.in) return want.in.includes(have);
    if (want.has !== undefined) return have.includes(want.has);
    return want.hasSome.some((x: number) => have.includes(x));
  });

function table(rows: Row[]) {
  let next = Math.max(0, ...rows.map((r) => r.id)) + 1;
  return {
    rows,
    findFirst: async ({ where }: any) =>
      rows.find((r) => match(r, where)) ?? null,
    findMany: async ({ where }: any) => rows.filter((r) => match(r, where)),
    create: async ({ data }: any) => {
      const row = { id: next++, taskId: null, ...data };
      rows.push(row);
      return row;
    },
    update: async ({ where, data }: any) =>
      Object.assign(
        rows.find((r) => r.id === where.id)!,
        data,
      ),
    updateMany: async ({ where, data }: any) => {
      const hit = rows.filter((r) => match(r, where));
      hit.forEach((r) => Object.assign(r, data));
      return { count: hit.length };
    },
    deleteMany: async ({ where }: any) => {
      const hit = rows.filter((r) => match(r, where));
      hit.forEach((r) => rows.splice(rows.indexOf(r), 1));
      return { count: hit.length };
    },
  };
}

const phase = (id: number, startedAt: string | null, endedAt = null) => ({
  id,
  pathId: 1,
  position: id,
  startedAt,
  endedAt,
});

const item = (over: Row): Row => ({
  id: 1,
  therapistId: T,
  clientId: C,
  status: 'planned',
  position: 0,
  taskId: null,
  sourceAddress: chair.sourceAddress,
  sourceKind: null,
  sourceId: null,
  ...over,
});

function setup(opts: { items?: Row[]; phases?: Row[]; path?: boolean } = {}) {
  const items = table(opts.items ?? []);
  const notes = table([]);
  const db: any = {
    therapyPlanItem: items,
    therapistNote: notes,
    therapyPath: table(
      opts.path === false ? [] : [{ id: 1, therapistId: T, clientId: C }],
    ),
    therapyPathPhase: table(
      opts.phases ?? [phase(1, '2026-01-01'), phase(2, null)],
    ),
  };
  db.$transaction = (fn: (tx: unknown) => unknown) => fn(db);
  const prisma = db as PrismaService;
  const save = (planTechniques = [chair], planItemIds?: number[]) =>
    createSessionNote(prisma, T, C, {
      date: '2026-01-05',
      text: 'x',
      planTechniques,
      planItemIds,
    });
  const remove = (id: number) =>
    deleteNoteRevertingPlan(prisma, T, { id, clientId: C });
  return { prisma, items: items.rows, notes: notes.rows, save, remove };
}

describe('техника записи → пункт плана', () => {
  it('сохранил заметку → пункт «в работе» в идущей фазе → удалил → пункта нет', async () => {
    const { items, save, remove } = setup();
    const note = await save();
    expect(items).toEqual([
      expect.objectContaining({
        status: 'active',
        phaseId: 1,
        rubric: 'session',
        sourceAddress: chair.sourceAddress,
      }),
    ]);
    expect(items[0].text).not.toContain(chair.text);
    expect(toView(items[0] as never).text).toBe(chair.text);
    expect(note.planItemIds).toEqual([items[0].id]);
    await remove(note.id);
    expect(items).toEqual([]);
  });

  it('идущей фазы нет — пункт «без фазы»', async () => {
    const { items, save } = setup({ phases: [phase(1, null)] });
    await save();
    expect(items[0].phaseId).toBeNull();
  });

  it('пути нет — план не трогается', async () => {
    const { items, save } = setup({ path: false });
    expect((await save()).planItemIds).toEqual([]);
    expect(items).toEqual([]);
  });

  it('пункт с техникой уже есть — отмечается без дубля, удаление возвращает «planned»', async () => {
    const { items, save, remove } = setup({ items: [item({ phaseId: 2 })] });
    const note = await save([chair], [1]);
    expect(items).toHaveLength(1);
    expect(note.planItemIds).toEqual([1]);
    expect(items[0]).toMatchObject({ status: 'active', phaseId: 2 });
    await remove(note.id);
    expect(items[0].status).toBe('planned');
  });

  it('старый пункт без адреса узнаётся по sourceKind/sourceId', async () => {
    const legacy = item({
      sourceAddress: null,
      sourceKind: 'technique',
      sourceId: 'chairwork',
      status: 'done',
    });
    const { items, save, remove } = setup({ items: [legacy] });
    const note = await save();
    expect(note.planItemIds).toEqual([1]);
    await remove(note.id);
    expect(items).toEqual([expect.objectContaining({ status: 'done' })]);
  });

  it('изменённый после записи пункт не удаляется: другой статус или выдан заданием', async () => {
    for (const change of [{ status: 'done' }, { taskId: 7 }]) {
      const { items, save, remove } = setup();
      const note = await save();
      Object.assign(items[0], change);
      await remove(note.id);
      expect(items).toHaveLength(1);
    }
  });

  it('созданный пункт живёт, пока отмечен другой записью', async () => {
    const { items, notes, save, remove } = setup();
    const first = await save();
    const second = await save();
    expect(items).toHaveLength(1);
    await remove(first.id);
    expect(items).toHaveLength(1);
    expect(notes[0].createdPlanItemIds).toEqual([items[0].id]);
    await remove(second.id);
    expect(items).toEqual([]);
  });

  it.each([
    { text: 'Стулья: Критик' },
    { rubric: 'between' },
    { phaseId: 2 },
    { status: 'done' },
  ])('поправил пункт → удалил заметку → пункт цел: %j', async (patch) => {
    const { prisma, items, save, remove } = setup();
    const note = await save();
    await updatePlanRow(
      prisma,
      T,
      { id: items[0].id, clientId: C, status: 'active' },
      patch,
    );
    // Статус вернули обратно: защищает память о правке, а не текущее значение.
    Object.assign(items[0], { status: 'active' });
    await remove(note.id);
    expect(items).toHaveLength(1);
    const view = toView(items[0] as never);
    expect(view.text).toBe(patch.text ?? chair.text);
    if (patch.phaseId) expect(view.phaseId).toBe(2);
    if (patch.rubric) expect(view.rubric).toBe('between');
  });

  it('тот же статус — не правка; выдача заданием память не стирает', async () => {
    const { prisma, items, notes, save } = setup();
    await save();
    const at = { id: items[0].id, clientId: C, status: 'active' };
    await updatePlanRow(prisma, T, at, { status: 'active', taskId: 7 });
    expect(notes[0].createdPlanItemIds).toEqual([items[0].id]);
  });

  it('удалённый пункт плана уходит и из «созданных» записи', async () => {
    const { prisma, items, notes, save } = setup();
    await save();
    await dropPlanItemFromNotes(prisma, T, C, items[0].id);
    expect(notes[0]).toMatchObject({
      planItemIds: [],
      createdPlanItemIds: [],
    });
  });
});
