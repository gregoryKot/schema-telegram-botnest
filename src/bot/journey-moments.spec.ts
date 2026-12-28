// Ключ нужен до импорта crypto: считаем по настоящему шифротексту, IV у каждой строки свой.
process.env.ENCRYPTION_KEY = 'ab'.repeat(32);

import { encrypt } from '../utils/crypto';
import { countMoments } from './journey-moments';

const row = (createdAt: string, situation: string) => ({
  createdAt: new Date(createdAt),
  situation: encrypt(situation)!,
});

const prisma = (entries: ReturnType<typeof row>[]) =>
  ({ modeDiaryEntry: { findMany: jest.fn(async () => entries) } }) as never;

describe('countMoments: разобранные моменты', () => {
  it('любая запись дневника режимов — момент; одна ситуация в один день — один', async () => {
    const moments = await countMoments(
      prisma([
        // Подсказка «разобрать связанный режим» пишет вторую запись с той же ситуацией.
        row('2026-03-02T10:05:00Z', 'Ссора с мамой'),
        row('2026-03-02T10:00:00Z', 'Ссора с мамой'),
        row('2026-03-02T09:00:00Z', 'Созвон'),
        row('2026-03-01T09:00:00Z', 'Ссора с мамой'),
      ]),
      1n,
    );
    expect(moments).toBe(3);
  });

  it('пустой дневник — ноль', async () => {
    expect(await countMoments(prisma([]), 1n)).toBe(0);
  });
});
