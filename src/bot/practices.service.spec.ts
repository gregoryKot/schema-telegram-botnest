import { NotFoundException } from '@nestjs/common';
import { PracticesService } from './practices.service';
import {
  createFakeTable,
  createFakeTransaction,
} from '../test-support/fake-prisma.spec-helper';

// Stateful in-memory fake Prisma для UserPractice + PracticePlan (общий
// src/test-support/fake-prisma.spec-helper.ts, этап 2.4 TEST_IMPROVEMENT_PLAN.md).
// Приоритет: read-after-write через шифрование practiceText/text, и
// изоляция по userId на checkinPlan (чужой план нельзя отметить выполненным).
function makeDb() {
  const plans: any[] = [];

  const db: any = {
    userPractice: createFakeTable([], { defaults: { createdAt: new Date() } }),
    practicePlan: createFakeTable(plans, {
      defaults: { createdAt: new Date(), done: null },
    }),
    // Отметка плана снимает вопрос о его дне — под локом перепланировки
    // (src/notification/missed-plan.ts): очередь и лок нужны и здесь.
    scheduledNotification: createFakeTable([]),
    user: createFakeTable([]),
    $executeRaw: jest.fn(async () => 0),
    _plans: plans,
  };
  db.$transaction = createFakeTransaction(db);
  return db;
}

describe('PracticesService — practice read-after-write', () => {
  it('сохранённая практика читается назад с расшифрованным текстом', async () => {
    const db = makeDb();
    const svc = new PracticesService(db);

    await svc.addPractice(1n, 'attachment', 'позвонить другу');
    const rows = await svc.getPractices(1n, 'attachment');

    expect(rows).toHaveLength(1);
    expect(rows[0].text).toBe('позвонить другу');
  });

  it('deletePractice стирает текст из планов, чужие и другие планы не трогает', async () => {
    const db = makeDb();
    const svc = new PracticesService(db);
    await svc.addPractice(1n, 'attachment', 'позвонить другу');
    const [row] = await svc.getPractices(1n, 'attachment');
    await svc.createPlan(1n, 'attachment', 'позвонить другу', '2026-07-20');
    await svc.createPlan(1n, 'attachment', 'другое', '2026-07-21');
    await svc.createPlan(2n, 'attachment', 'позвонить другу', '2026-07-20');

    await svc.deletePractice(1n, row.id);

    const mine = await svc.getPlanHistory(1n, 100000);
    expect(mine.map((p: any) => p.practiceText).sort()).toEqual([
      'Практика удалена',
      'другое',
    ]);
    const other = await svc.getPlanHistory(2n, 100000);
    expect(other[0].practiceText).toBe('позвонить другу');
  });

  it('две практики с одним текстом: удаление одной не стирает план второй', async () => {
    const db = makeDb();
    const svc = new PracticesService(db);
    await svc.addPractice(1n, 'attachment', 'позвонить другу');
    await svc.addPractice(1n, 'attachment', 'позвонить другу');
    const [first] = await svc.getPractices(1n, 'attachment');
    await svc.createPlan(1n, 'attachment', 'позвонить другу', '2026-07-20');

    await svc.deletePractice(1n, first.id);

    const [second] = await svc.getPractices(1n, 'attachment');
    const [plan] = await svc.getPlanHistory(1n, 100000);
    expect(plan.practiceText).toBe('позвонить другу');

    await svc.deletePractice(1n, second.id);
    const [scrubbed] = await svc.getPlanHistory(1n, 100000);
    expect(scrubbed.practiceText).toBe('Практика удалена');
  });

  it('deletePractice чужим userId не удаляет запись', async () => {
    const db = makeDb();
    const svc = new PracticesService(db);
    await svc.addPractice(1n, 'attachment', 'x');
    const [row] = await svc.getPractices(1n, 'attachment');

    await expect(svc.deletePractice(2n, row.id)).rejects.toThrow(
      NotFoundException,
    ); // C-8: чужая запись — 404

    expect(await svc.getPractices(1n, 'attachment')).toHaveLength(1);
  });
});

describe('PracticesService — план: read-after-write и изоляция чек-ина', () => {
  it('createPlan возвращает практикTекст открытым текстом (не шифроблоб)', async () => {
    const db = makeDb();
    const svc = new PracticesService(db);

    const plan = await svc.createPlan(
      1n,
      'attachment',
      'написать письмо',
      '2026-07-20',
    );

    expect(plan.practiceText).toBe('написать письмо');
  });

  it('checkinPlan чужим userId не меняет чужой план (ownership-инвариант)', async () => {
    const db = makeDb();
    const svc = new PracticesService(db);
    const plan = await svc.createPlan(1n, 'attachment', 'x', '2026-07-20');

    await expect(svc.checkinPlan(2n, plan.id, true)).rejects.toThrow(
      NotFoundException,
    ); // C-8: чужой план — 404, не 200

    expect(db._plans[0].done).toBeNull();
  });

  it('checkinPlan владельцем помечает план выполненным', async () => {
    const db = makeDb();
    const svc = new PracticesService(db);
    const plan = await svc.createPlan(1n, 'attachment', 'x', '2026-07-20');

    await svc.checkinPlan(1n, plan.id, true);

    expect(db._plans[0].done).toBe(true);
  });

  it('getMissedPlans возвращает только незавершённые планы точной даты', async () => {
    const db = makeDb();
    const svc = new PracticesService(db);
    await svc.createPlan(1n, 'attachment', 'просрочен', '2026-07-15');
    const done = await svc.createPlan(
      1n,
      'attachment',
      'выполнен',
      '2026-07-15',
    );
    await svc.checkinPlan(1n, done.id, true);

    const missed = await svc.getMissedPlans(1n, '2026-07-15');

    expect(missed).toHaveLength(1);
    expect(missed[0].practiceText).toBe('просрочен');
  });

  it('getPendingPlans фильтрует по дате >= и done === null', async () => {
    const db = makeDb();
    const svc = new PracticesService(db);
    await svc.createPlan(1n, 'attachment', 'старый', '2026-07-10');
    await svc.createPlan(1n, 'attachment', 'будущий', '2026-07-20');

    const pending = await svc.getPendingPlans(1n, '2026-07-15');

    expect(pending.map((p) => p.practiceText)).toEqual(['будущий']);
  });

  it('getPlanHistory возвращает планы за N дней (по scheduledDate >= сегодня-N), с расшифрованным текстом и отсортированные по дате desc', async () => {
    const db = makeDb();
    const svc = new PracticesService(db);
    const today = new Date();
    const iso = (daysAgo: number) =>
      new Date(today.getTime() - daysAgo * 86_400_000)
        .toISOString()
        .slice(0, 10);

    await svc.createPlan(1n, 'attachment', 'слишком старый', iso(30));
    await svc.createPlan(1n, 'attachment', 'недавний', iso(2));
    await svc.createPlan(1n, 'attachment', 'сегодняшний', iso(0));

    const history = await svc.getPlanHistory(1n, 7);

    expect(history.map((h) => h.practiceText)).toEqual([
      'сегодняшний',
      'недавний',
    ]);
  });

  it('getPlanHistory не подмешивает чужие планы (изоляция по userId)', async () => {
    const db = makeDb();
    const svc = new PracticesService(db);
    await svc.createPlan(
      1n,
      'attachment',
      'моё',
      new Date().toISOString().slice(0, 10),
    );
    await svc.createPlan(
      2n,
      'attachment',
      'чужое',
      new Date().toISOString().slice(0, 10),
    );

    const history = await svc.getPlanHistory(1n, 7);

    expect(history.map((h) => h.practiceText)).toEqual(['моё']);
  });
});

// Хвост волны 2: «Мой путь» искал запись в getPlanHistory(365) — шаг плана
// старше года открывался пустым. Теперь — по id, без окна.
describe('PracticesService.getPlan — шаг плана по id', () => {
  it('сохранил шаг два года назад → нашёл по id с текстом, хотя в окне истории его нет', async () => {
    const svc = new PracticesService(makeDb());
    const old = await svc.createPlan(1n, 'play', 'погулять', '2024-03-01');
    expect(await svc.getPlanHistory(1n, 365)).toEqual([]);
    const found = await svc.getPlan(1n, old.id);
    expect(found).toMatchObject({ id: old.id, practiceText: 'погулять' });
  });

  it('чужой и несуществующий id — 404', async () => {
    const svc = new PracticesService(makeDb());
    const plan = await svc.createPlan(1n, 'play', 'моё', '2024-03-01');
    await expect(svc.getPlan(2n, plan.id)).rejects.toThrow(NotFoundException);
    await expect(svc.getPlan(1n, plan.id + 1)).rejects.toThrow(
      NotFoundException,
    );
  });
});
