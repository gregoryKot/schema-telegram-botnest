import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import {
  createFakeTable,
  createFakeTransaction,
} from '../test-support/fake-prisma.spec-helper';
import { TherapyPathService } from './therapy-path.service';
import { TherapyPlanService } from './therapy-plan.service';
import { PATH_PHASES_MAX } from './therapy-path.types';
import { NoActiveRelationError } from './therapy-errors';

const T = 9n;
const OTHER_T = 10n;
const C1 = 7n;
const C2 = 8n;
const STRANGER = 99n;

function setup() {
  const stamps = () => ({ createdAt: new Date(), updatedAt: new Date() });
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
    therapistNote: { findMany: async () => [], update: async () => ({}) },
    therapyPlanItem: createFakeTable([], {
      defaults: () => ({
        status: 'planned',
        taskId: null,
        phaseId: null,
        ...stamps(),
      }),
    }),
  };
  prisma.therapistNote = createFakeTable([]);
  prisma.$transaction = createFakeTransaction(prisma);
  // Связи: T ведёт C1 и C2, OTHER_T — только C1.
  const clients = new Map([
    [T, [C1, C2]],
    [OTHER_T, [C1]],
  ]);
  const relations = {
    assertHasClient: async (t: bigint, c: bigint) => {
      if (!clients.get(t)?.includes(c)) throw new NoActiveRelationError();
    },
  };
  const service = new TherapyPathService(prisma as never, relations as never);
  const plan = new TherapyPlanService(prisma as never, relations as never);
  return { service, plan, clients, prisma };
}

const draft = (name: string, weeks = 4) => ({ name, weeks });
const input = {
  startDate: '2026-11-02',
  templateId: 'general',
  phases: [
    {
      ...draft('Оценка'),
      goal: 'собрать картину',
      templatePhaseId: 'assessment',
    },
    draft('Связь', 12),
    draft('Изменения', 24),
  ],
};
const names = (path: { phases: { name: string }[] } | null) =>
  path?.phases.map((p) => p.name);

describe('TherapyPathService', () => {
  it('создал → нашёл: путь с фазами по порядку', async () => {
    const { service } = setup();
    const created = await service.create(T, C1, input);

    const found = await service.get(T, C1);
    expect(found).toEqual(created);
    expect(found).not.toHaveProperty('clientId'); // Т8 (В): id клиента не отдаётся
    expect(found).toMatchObject({
      startDate: '2026-11-02',
      templateId: 'general',
    });
    expect(found?.phases[0]).toMatchObject({
      position: 0,
      name: 'Оценка',
      goal: 'собрать картину',
      weeks: 4,
      templatePhaseId: 'assessment',
      startedAt: null,
      endedAt: null,
      criteriaDone: [],
      note: null,
    });
    expect(names(found)).toEqual(['Оценка', 'Связь', 'Изменения']);
    expect(typeof found?.createdAt).toBe('string');
    expect(await service.get(T, C2)).toBeNull();
  });

  it('«Показать клиенту»: включил → выключил; офлайн-клиенту включить нельзя (400)', async () => {
    const { service, clients } = setup();
    await service.create(T, C1, input);
    expect((await service.setShown(T, C1, true)).shownToClient).toBe(true);
    expect((await service.setShown(T, C1, false)).shownToClient).toBe(false);
    const OFFLINE = -5n;
    clients.get(T)?.push(OFFLINE);
    await service.create(T, OFFLINE, input);
    await expect(service.setShown(T, OFFLINE, true)).rejects.toThrow(
      'Offline client has no account',
    );
    expect((await service.get(T, OFFLINE))?.shownToClient).toBe(false);
  });

  it('путь у пары один: повтор — 409, второго пути нет', async () => {
    const { service } = setup();
    await service.create(T, C1, input);
    await expect(service.create(T, C1, input)).rejects.toThrow(
      ConflictException,
    );
    // Другой терапевт того же клиента ведёт свой путь.
    await service.create(OTHER_T, C1, { ...input, phases: [draft('Своя')] });
    expect(names(await service.get(T, C1))).toHaveLength(3);
  });

  it('чужой клиент: путь не читается, не создаётся и не правится', async () => {
    const { service } = setup();
    const relation = 'No active relation';
    await expect(service.get(T, STRANGER)).rejects.toThrow(relation);
    await expect(service.create(T, STRANGER, input)).rejects.toThrow(relation);
    await expect(service.setStart(T, STRANGER, '2026-12-01')).rejects.toThrow(
      relation,
    );
    await expect(service.remove(T, STRANGER)).rejects.toThrow(relation);
    await expect(service.addPhase(T, STRANGER, draft('Фаза'))).rejects.toThrow(
      relation,
    );
    await expect(service.reorder(T, STRANGER, [1])).rejects.toThrow(relation);
  });

  it('фаза чужого пути и фаза после разрыва связи — 404 для правки, перехода, возврата и удаления', async () => {
    const { service, clients } = setup();
    const mine = await service.create(T, C1, input);
    const id = mine.phases[0].id;
    const attempts = (t: bigint) => [
      service.updatePhase(t, id, { name: 'взлом' }),
      service.advance(t, id, '2026-12-01'),
      service.removePhase(t, id),
    ];
    for (const attempt of attempts(OTHER_T))
      await expect(attempt).rejects.toThrow(NotFoundException);
    clients.set(T, [C2]);
    for (const attempt of attempts(T))
      await expect(attempt).rejects.toThrow(NotFoundException);
    clients.set(T, [C1, C2]);
    expect((await service.get(T, C1))?.phases[0]).toMatchObject({
      name: 'Оценка',
      endedAt: null,
    });
  });

  it('срок необязателен: фаза без срока читается с null, правка null стирает срок', async () => {
    const { service } = setup();
    const created = await service.create(T, C1, {
      ...input,
      phases: [{ name: 'Оценка' }, draft('Связь', 12)],
    });
    expect((await service.get(T, C1))?.phases.map((p) => p.weeks)).toEqual([
      null,
      12,
    ]);
    const path = await service.updatePhase(T, created.phases[1].id, {
      weeks: null,
    });
    expect(path.phases.map((p) => p.weeks)).toEqual([null, null]);
  });

  it('правка фазы меняет только присланное; null стирает значение', async () => {
    const { service } = setup();
    const { phases } = await service.create(T, C1, input);
    const id = phases[0].id;
    await service.updatePhase(T, id, {
      note: 'идёт медленно',
      criteriaDone: [0, 2],
      startedAt: '2026-11-03',
    });
    const path = await service.updatePhase(T, id, { goal: null, weeks: 6 });
    expect(path.phases[0]).toMatchObject({
      name: 'Оценка',
      goal: null,
      weeks: 6,
      note: 'идёт медленно',
      criteriaDone: [0, 2],
      startedAt: '2026-11-03',
    });
  });

  it('переход: фаза закрыта днём, следующая по порядку начата тем же днём', async () => {
    const { service } = setup();
    const { phases } = await service.create(T, C1, input);
    const [a, b, c] = phases.map((p) => p.id);
    // «Следующая» — по position, а не по id.
    await service.reorder(T, C1, [a, c, b]);

    const path = await service.advance(T, a, '2026-12-01');
    expect(path.phases.map((p) => [p.id, p.startedAt, p.endedAt])).toEqual([
      [a, null, '2026-12-01'],
      [c, '2026-12-01', null],
      [b, null, null],
    ]);

    // Последняя фаза закрывается одна.
    const last = await service.advance(T, b, '2027-06-01');
    expect(last.phases[2]).toMatchObject({ id: b, endedAt: '2027-06-01' });
    expect(last.phases[1].startedAt).toBe('2026-12-01');
  });

  it('возврат: переход → «Вернуть» → путь прежний, критерии и пункты на месте', async () => {
    const { service, plan } = setup();
    const { phases } = await service.create(T, C1, input);
    const [a, b] = phases.map((p) => p.id);
    await service.updatePhase(T, a, {
      startedAt: '2026-11-02',
      criteriaDone: [1],
    });
    const created = await plan.create(T, [C1], {
      rubric: 'custom',
      text: 'пункт',
    });
    const item = created[0].id;
    await plan.update(T, item, { phaseId: a });
    const before = await service.get(T, C1);

    await service.advance(T, a, '2026-12-01');
    const back = await service.reopen(T, a);
    expect(back.phases).toEqual(before!.phases);
    expect((await service.get(T, C1))?.phases).toEqual(before!.phases);
    expect((await plan.list(T, C1))[0].phaseId).toBe(a);

    // Не закончена — возвращать нечего; пройденная раньше последней — тоже 400.
    await expect(service.reopen(T, a)).rejects.toThrow(BadRequestException);
    await service.advance(T, a, '2026-12-01');
    await service.advance(T, b, '2026-12-20');
    await expect(service.reopen(T, a)).rejects.toThrow(BadRequestException);
    const second = await service.reopen(T, b);
    expect(second.phases.map((p) => [p.startedAt, p.endedAt])).toEqual([
      ['2026-11-02', '2026-12-01'],
      ['2026-12-01', null],
      [null, null],
    ]);
  });

  it('порядок: начатые и пройденные стоят на месте; старую перестановку можно вернуть', async () => {
    const { service, prisma } = setup();
    const { phases } = await service.create(T, C1, input);
    const [a, b, c] = phases.map((p) => p.id);
    await service.updatePhase(T, a, { startedAt: '2026-11-02' });
    await service.advance(T, a, '2026-12-01');
    for (const ids of [
      [b, a, c],
      [a, c, b],
      [c, a, b],
    ])
      await expect(service.reorder(T, C1, ids)).rejects.toThrow(
        BadRequestException,
      );
    expect(names(await service.get(T, C1))).toEqual([
      'Оценка',
      'Связь',
      'Изменения',
    ]);
    // Так путь портили до запрета: идущая раньше пройденной.
    const table = prisma.therapyPathPhase as {
      update: (q: unknown) => Promise<unknown>;
    };
    await table.update({ where: { id: a }, data: { position: 1 } });
    await table.update({ where: { id: b }, data: { position: 0 } });
    expect(names(await service.reorder(T, C1, [a, b, c]))).toEqual([
      'Оценка',
      'Связь',
      'Изменения',
    ]);
  });

  it('конец фазы раньше начала — 400 в правке и переходе, в том числе когда пришла одна дата', async () => {
    const { service } = setup();
    const { phases } = await service.create(T, C1, input);
    const a = phases[0].id;
    await service.updatePhase(T, a, { startedAt: '2026-11-10' });
    await expect(
      service.updatePhase(T, a, { endedAt: '2026-11-09' }),
    ).rejects.toThrow(BadRequestException);
    await expect(
      service.updatePhase(T, a, {
        startedAt: '2026-11-12',
        endedAt: '2026-11-11',
      }),
    ).rejects.toThrow(BadRequestException);
    await expect(service.advance(T, a, '2026-11-09')).rejects.toThrow(
      BadRequestException,
    );
    // ничего не записано
    expect((await service.get(T, C1))?.phases[0].endedAt).toBeNull();

    // тот же день и позже — можно; пришла только дата начала позже сохранённого конца — 400
    await service.updatePhase(T, a, { endedAt: '2026-11-10' });
    await expect(
      service.updatePhase(T, a, { startedAt: '2026-11-11' }),
    ).rejects.toThrow(BadRequestException);
  });

  it('addPhase: сначала берёт строку пути (замок против параллельного добавления), позиции подряд', async () => {
    const { service, prisma } = setup();
    await service.create(T, C1, input);
    const table = prisma.therapyPath as {
      update: (a: unknown) => Promise<unknown>;
    };
    const spy = jest.spyOn(table, 'update');
    await service.addPhase(T, C1, draft('А'));
    const path = await service.addPhase(T, C1, draft('Б'));
    expect(spy).toHaveBeenCalledTimes(2);
    const positions = path.phases.map((p) => p.position);
    expect(new Set(positions).size).toBe(positions.length);
  });

  it('порядок: ids — ровно множество фаз пути, иначе 400 и порядок прежний', async () => {
    const { service } = setup();
    const { phases } = await service.create(T, C1, input);
    const [a, b, c] = phases.map((p) => p.id);
    const foreign = (await service.create(T, C2, input)).phases[0].id;

    for (const ids of [
      [a, b],
      [a, b, foreign],
      [a, b, c, foreign],
    ])
      await expect(service.reorder(T, C1, ids)).rejects.toThrow(
        BadRequestException,
      );
    expect(names(await service.get(T, C1))).toEqual([
      'Оценка',
      'Связь',
      'Изменения',
    ]);
    expect(names(await service.reorder(T, C1, [c, a, b]))).toEqual([
      'Изменения',
      'Оценка',
      'Связь',
    ]);
  });

  it('фаза добавляется в конец; двадцать первая — 400', async () => {
    const { service } = setup();
    await service.create(T, C1, {
      startDate: '2026-11-02',
      phases: Array.from({ length: PATH_PHASES_MAX - 1 }, (_, i) =>
        draft(`Фаза ${i + 1}`),
      ),
    });
    const path = await service.addPhase(T, C1, draft('Последняя'));
    expect(path.phases).toHaveLength(PATH_PHASES_MAX);
    expect(path.phases.at(-1)).toMatchObject({
      name: 'Последняя',
      position: PATH_PHASES_MAX - 1,
    });
    await expect(service.addPhase(T, C1, draft('Лишняя'))).rejects.toThrow(
      BadRequestException,
    );
    await expect(service.addPhase(T, C2, draft('Фаза'))).rejects.toThrow(
      NotFoundException,
    );
  });

  it('старт пути правится, удаление фазы и пути; повторное удаление пути — не ошибка', async () => {
    const { service } = setup();
    const { phases } = await service.create(T, C1, input);
    expect((await service.setStart(T, C1, '2026-12-07')).startDate).toBe(
      '2026-12-07',
    );
    expect(names(await service.removePhase(T, phases[1].id))).toEqual([
      'Оценка',
      'Изменения',
    ]);
    await service.remove(T, C1);
    expect(await service.get(T, C1)).toBeNull();
    await expect(service.remove(T, C1)).resolves.toBeUndefined();
  });

  it('пункт плана встаёт только в фазу пути своей пары; null снимает с фазы', async () => {
    const { service, plan } = setup();
    const own = (await service.create(T, C1, input)).phases[0].id;
    const otherClient = (await service.create(T, C2, input)).phases[0].id;
    const otherTherapist = (await service.create(OTHER_T, C1, input)).phases[0]
      .id;
    const [item] = await plan.create(T, [C1], {
      rubric: 'cognitive',
      text: 'проверка убеждений',
    });
    expect(item.phaseId).toBeNull();

    for (const phaseId of [otherClient, otherTherapist, 9999])
      await expect(plan.update(T, item.id, { phaseId })).rejects.toThrow(
        NotFoundException,
      );
    expect((await plan.update(T, item.id, { phaseId: own })).phaseId).toBe(own);
    expect((await plan.list(T, C1))[0].phaseId).toBe(own);
    expect(
      (await plan.update(T, item.id, { phaseId: null })).phaseId,
    ).toBeNull();
  });
});
