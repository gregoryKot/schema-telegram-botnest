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

  it.each<[string, (s: TherapyPathService, ids: number[]) => Promise<unknown>]>(
    [
      ['имя фазы', (s, ids) => s.updatePhase(T, ids[0], { name: 'Своя' })],
      ['срок', (s, ids) => s.updatePhase(T, ids[0], { weeks: 3 })],
      ['новая фаза', (s) => s.addPhase(T, C, { name: 'Ещё' })],
      ['удалённая фаза', (s, ids) => s.removePhase(T, ids[2])],
      ['порядок', (s, ids) => s.reorder(T, C, [ids[0], ids[2], ids[1]])],
      ['переход', (s, ids) => s.advance(T, ids[0], '2026-12-02')],
      ['старт', (s) => s.setStart(T, C, '2026-11-01')],
      ['показан клиенту', (s) => s.setShown(T, C, true)],
    ],
  )('тронутый путь (%s) не заменяется', async (_name, edit) => {
    const { service } = setup();
    const path = await service.create(T, C, { ...base, startPhase: 0 });
    expect(path.replaceable).toBe(true);
    await edit(
      service,
      path.phases.map((p) => p.id),
    );
    expect((await service.get(T, C))?.replaceable).toBe(false);
    await expect(
      service.create(T, C, { ...base, replace: true }),
    ).rejects.toThrow(ConflictException);
  });

  it('нетронутый путь заменяется', async () => {
    const { service } = setup();
    await service.create(T, C, { ...base, startPhase: 0, items: seed });
    const next = await service.create(T, C, {
      ...base,
      startDate: '2026-11-01',
      replace: true,
    });
    expect(next).toMatchObject({ startDate: '2026-11-01', replaceable: true });
  });

  it('путь без фаз: startPhase 0 не ошибка', async () => {
    const { service } = setup();
    const path = await service.create(T, C, {
      ...base,
      phases: [],
      startPhase: 0,
    });
    expect(path.phases).toEqual([]);
  });

  it('перешёл → вернул: на листе прежние дела, дела отменённой фазы снова намечены', async () => {
    const { service, plan } = setup();
    const path = await service.create(T, C, {
      ...base,
      startPhase: 0,
      items: seed,
    });
    await service.advance(T, path.phases[0].id, '2026-12-05');
    await plan.create(T, [C], {
      rubric: 'session',
      text: 'Дело второй фазы',
      phaseId: path.phases[1].id,
      status: 'active',
    });
    await service.reopen(T, path.phases[0].id);
    const found = await plan.list(T, C);
    expect(texts(found.filter((i) => i.status === 'active'))).toEqual(
      seed.map((s) => s.text),
    );
    expect(found.find((i) => i.text === 'Дело второй фазы')?.status).toBe(
      'planned',
    );
  });

  it('правка текста сделанного пункта не двигает дату отметки', async () => {
    const { service, plan, items } = setup();
    await service.create(T, C, { ...base, startPhase: 0, items: seed });
    const [first] = await plan.list(T, C);
    const marked = new Date('2026-12-01T10:00:00.000Z');
    await items.update({
      where: { id: first.id },
      data: { status: 'done', updatedAt: marked },
    });
    await plan.update(T, first.id, { text: 'Иначе' });
    expect(items.update).toHaveBeenLastCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ updatedAt: marked }) as unknown,
      }),
    );
  });
});
