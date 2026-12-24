import { NotFoundException } from '@nestjs/common';
import { ClientPathController } from './client-path.controller';
import { findClientPath } from './client-path';
import type { PrismaService } from '../prisma/prisma.service';
import type { AuthRequest } from '../api/request-utils';
import { ClientPathService } from './client-path.service';

jest.mock('./client-path', () => ({ findClientPath: jest.fn() }));
const find = findClientPath as jest.MockedFunction<typeof findClientPath>;

describe('ClientPathController — свой путь по userId из гварда', () => {
  const prisma = {} as PrismaService;
  const req = { webUser: { userId: 20n } } as unknown as AuthRequest;
  const controller = new ClientPathController(new ClientPathService(prisma));

  it('путь показан — отдаёт его, ищет по клиенту из гварда', async () => {
    const view = { phases: ['Оценка'], current: 0, week: 1, weeks: 4 };
    find.mockResolvedValue(view);
    await expect(controller.getMyPath(req)).resolves.toBe(view);
    expect(find).toHaveBeenCalledWith(prisma, 20n);
  });

  it('не показан или связи нет — 404', async () => {
    find.mockResolvedValue(null);
    await expect(controller.getMyPath(req)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
