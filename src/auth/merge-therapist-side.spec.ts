import { remapTherapistSideRows } from './merge-therapist-side';

// Слияние только переносит ключи пары: содержимое строк (шифротекст, в том числе
// нечитаемый) не читается и не пишется — assertWritable здесь не к чему.
describe('remapTherapistSideRows', () => {
  it('UPDATE меняет только therapistId/clientId, поля с текстом не трогает', async () => {
    const sql: string[] = [];
    const tx = {
      $executeRaw: jest.fn((q: { strings: readonly string[] }) => {
        sql.push(q.strings.join('?'));
        return Promise.resolve(0);
      }),
    };
    await remapTherapistSideRows(tx as never, 1n, 2n);
    const updates = sql.filter((q) => /^\s*UPDATE/.test(q));
    expect(updates).toHaveLength(10); // 5 таблиц THERAPIST_SIDE_TABLES × 2 стороны пары
    for (const q of updates)
      expect(q).toMatch(/SET "(therapistId|clientId)" = \?\s+WHERE/);
    expect(sql.every((q) => /^\s*(UPDATE|DELETE)/.test(q))).toBe(true);
    expect(sql.some((q) => /SELECT|INSERT/.test(q))).toBe(false);
  });
});
