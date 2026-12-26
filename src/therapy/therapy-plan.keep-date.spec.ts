import { updatePlanRow } from './therapy-plan.update';

// По `updatedAt` лист сессии решает, что из сделанного уже ушло: правка старого дела его не возвращает.
const MARKED = new Date('2026-12-01T10:00:00.000Z');

async function written(status: string, patch: { [k: string]: unknown }) {
  const update = jest.fn(async (_args: { data: { updatedAt?: Date } }) => ({}));
  const tx = {
    therapyPlanItem: { update },
    therapistNote: { findMany: async () => [], update: async () => ({}) },
  };
  const prisma = { $transaction: (run: (t: typeof tx) => unknown) => run(tx) };
  const item = { id: 1, clientId: 2n, status, updatedAt: MARKED };
  await updatePlanRow(prisma as never, 1n, item, patch);
  return update.mock.calls[0][0].data.updatedAt;
}

describe('дата отметки «сделано»', () => {
  it.each([{ text: 'новый текст' }, { phaseId: 3 }, { status: 'done' }])(
    'правка сделанного пункта %o дату не двигает',
    async (patch) => {
      expect(await written('done', patch)).toBe(MARKED);
    },
  );

  it('смена статуса и правка неотмеченного пункта дату обновляют', async () => {
    expect(await written('done', { status: 'active' })).toBeUndefined();
    expect(await written('active', { status: 'done' })).toBeUndefined();
    expect(await written('planned', { text: 'новый текст' })).toBeUndefined();
  });
});
