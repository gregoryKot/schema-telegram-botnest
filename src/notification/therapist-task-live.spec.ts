import { isTherapistTaskLive } from './therapist-task-live';

const prismaWith = (task: object | null, relations: number) =>
  ({
    userTask: { findFirst: async () => task },
    therapyRelation: { count: async () => relations },
  }) as never;

describe('isTherapistTaskLive', () => {
  it('задание открыто и связь активна — в силе', async () => {
    const p = prismaWith({ assignedBy: 9n }, 1);
    expect(await isTherapistTaskLive(p, 1n, { taskId: 7 })).toBe(true);
  });
  it('задания нет (удалено или закрыто) — не в силе', async () => {
    expect(
      await isTherapistTaskLive(prismaWith(null, 1), 1n, { taskId: 7 }),
    ).toBe(false);
  });
  it('связь с выдавшим разорвана — не в силе', async () => {
    const p = prismaWith({ assignedBy: 9n }, 0);
    expect(await isTherapistTaskLive(p, 1n, { taskId: 7 })).toBe(false);
  });
  it('задание «от себя» — в силе без связи', async () => {
    const p = prismaWith({ assignedBy: null }, 0);
    expect(await isTherapistTaskLive(p, 1n, { taskId: 7 })).toBe(true);
  });
  it('запрос теста без taskId — по наличию активной связи', async () => {
    expect(await isTherapistTaskLive(prismaWith(null, 1), 1n, {})).toBe(true);
    expect(await isTherapistTaskLive(prismaWith(null, 0), 1n, null)).toBe(
      false,
    );
  });
});
