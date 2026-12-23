import { DiaryService } from './diary.service';
import type { PrismaService } from '../prisma/prisma.service';

describe('DiaryService.countDiaryEntries', () => {
  it('складывает три count только по владельцу, строк не читает', async () => {
    const model = (n: number) => ({
      count: jest.fn().mockResolvedValue(n),
      findMany: jest.fn(),
    });
    const prisma = {
      schemaDiaryEntry: model(40),
      modeDiaryEntry: model(35),
      gratitudeDiaryEntry: model(31),
    };
    const service = new DiaryService(prisma as unknown as PrismaService);

    await expect(service.countDiaryEntries(7n)).resolves.toEqual({
      count: 106,
    });
    for (const m of Object.values(prisma)) {
      expect(m.count).toHaveBeenCalledWith({ where: { userId: 7n } });
      expect(m.findMany).not.toHaveBeenCalled();
    }
  });
});
