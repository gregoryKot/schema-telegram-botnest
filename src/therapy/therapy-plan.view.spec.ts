// toView: выполнение выданного задания видно в пункте плана (taskDone), без новой таблицы.
import type { TherapyPlanItem } from '@prisma/client';
import { toView } from './therapy-plan.view';

const row = (taskId: number | null) =>
  ({
    id: 1,
    therapistId: 1n,
    clientId: 2n,
    rubric: 'between',
    text: 'пункт',
    status: 'planned',
    position: 0,
    sourceAddress: null,
    sourceKind: null,
    sourceId: null,
    sourceField: null,
    taskId,
    phaseId: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  }) as unknown as TherapyPlanItem;

describe('toView.taskDone', () => {
  it('без задания и с открытым — null; сделано — true; «не вышло» — false', () => {
    expect(toView(row(null)).taskDone).toBeNull();
    expect(toView({ ...row(5), task: { done: null } }).taskDone).toBeNull();
    expect(toView({ ...row(5), task: { done: true } }).taskDone).toBe(true);
    expect(toView({ ...row(5), task: { done: false } }).taskDone).toBe(false);
  });
});
