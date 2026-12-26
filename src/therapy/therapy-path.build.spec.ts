import { BadRequestException, ConflictException } from '@nestjs/common';
import {
  createFakeTable,
  createFakeTransaction,
} from '../test-support/fake-prisma.spec-helper';
import { TherapyPathService } from './therapy-path.service';
import { TherapyPlanService } from './therapy-plan.service';

const T = 9n;
const C = 7n;

function setup() {
  const stamps = () => ({ createdAt: new Date(0), updatedAt: new Date(0) });
  const items = createFakeTable([], {
    defaults: () => ({
      status: 'planned',
      taskId: null,
      phaseId: null,
      ...stamps(),
    }),
  });
  const notes = createFakeTable([]);
  const prisma: Record<string, unknown> = {
    therapyPath: createFakeTable([], {
      defaults: () => ({ shownToClient: false, ...stamps() }),
    }),
    therapyPathPhase: createFakeTable([], {
      defaults: () => ({
        goal: null,
        note: null,
        startedAt: null,
        endedAt: null,
        criteriaDone: [],
        ...stamps(),
      }),
    }),
    therapyPlanItem: items,
    therapistNote: notes,
  };
  prisma.$transaction = createFakeTransaction(prisma);
  const relations = { assertHasClient: async () => {} };
  const service = new TherapyPathService(prisma as never, relations as never);
  const plan = new TherapyPlanService(prisma as never, relations as never);
  return { service, plan, items, notes };
}

const phases = [{ name: 'Оценка' }, { name: 'Начало' }, { name: 'Середина' }];
const base = { startDate: '2026-12-01', templateId: 'general', phases };
const seed = [
  { rubric: 'session', text: 'История жизни и запрос' },
  { rubric: 'session', text: 'Опросник схем' },
];
const texts = (list: { text: string }[]) => list.map((i) => i.text);

describe('сборка пути одной транзакцией', () => {
  it('фаза идёт, первые дела стоят в ней «на сессию»', async () => {
    const { service, plan } = setup();
    const path = await service.create(T, C, {
      ...base,
      startPhase: 0,
      items: seed,
    });
    expect(path.phases[0].startedAt).toBe('2026-12-01');
    expect(path.phases[1].startedAt).toBeNull();
    const found = await plan.list(T, C);
    expect(texts(found)).toEqual(seed.map((s) => s.text));
    for (const i of found)
      expect(i).toMatchObject({ status: 'active', phaseId: path.phases[0].id });
  });

  it('клиент уже в терапии: фазы до выбранной пройдены', async () => {
    const { service } = setup();
    const path = await service.create(T, C, { ...base, startPhase: 2 });
    expect(path.phases.map((p) => [p.startedAt, p.endedAt])).toEqual([
      ['2026-12-01', '2026-12-01'],
      ['2026-12-01', '2026-12-01'],
      ['2026-12-01', null],
    ]);
  });

  it('несуществующая фаза и дела без старта — 400', async () => {
    const { service } = setup();
    await expect(
      service.create(T, C, { ...base, startPhase: 3 }),
    ).rejects.toThrow(BadRequestException);
    await expect(
      service.create(T, C, { ...base, items: seed }),
    ).rejects.toThrow(BadRequestException);
  });

  it('замена пути убирает только нетронутые пункты сборки', async () => {
    const { service, plan, items, notes } = setup();
    await plan.create(T, [C], { rubric: 'custom', text: 'Мой пункт' });
    await service.create(T, C, {
      ...base,
      startPhase: 0,
      items: [...seed, { rubric: 'session', text: 'В записи' }],
    });
    const [, history, questionnaire, noted] = await plan.list(T, C);
    await items.update({
      where: { id: questionnaire.id },
      data: { updatedAt: new Date(Date.now() + 1000) },
    });
    await notes.create({
      data: { therapistId: T, clientId: C, planItemIds: [noted.id] },
    });

    await service.create(T, C, {
      ...base,
      startDate: '2026-11-01',
      replace: true,
    });

    const left = texts(await plan.list(T, C));
    expect(left).not.toContain(history.text);
    expect(left).toEqual(['Мой пункт', 'Опросник схем', 'В записи']);
    expect((await service.get(T, C))?.startDate).toBe('2026-11-01');
  });

  it('путь с отмеченным критерием не заменяется; без replace — прежние 409', async () => {
    const { service } = setup();
    const path = await service.create(T, C, base);
    await expect(service.create(T, C, base)).rejects.toThrow(ConflictException);
    await service.updatePhase(T, path.phases[0].id, { criteriaDone: [0] });
    await expect(
      service.create(T, C, { ...base, replace: true }),
    ).rejects.toThrow(ConflictException);
  });
});
