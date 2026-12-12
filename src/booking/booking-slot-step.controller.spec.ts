import { ForbiddenException } from '@nestjs/common';
import { BookingSlotStepController } from './booking-slot-step.controller';

const ADMIN_KEY = 'super-secret-key-0123456789-abcdefghij';

function makeController(stored: string | null = null) {
  const prisma = {
    bookingSetting: {
      findUnique: jest.fn(async () => (stored ? { value: stored } : null)),
      upsert: jest.fn(async () => undefined),
    },
  };
  const config = { get: () => ADMIN_KEY };
  return {
    controller: new BookingSlotStepController(prisma as any, config as any),
    prisma,
  };
}

describe('BookingSlotStepController', () => {
  it('неверный x-admin-key: GET и PUT отклонены, запись не сделана', async () => {
    const { controller, prisma } = makeController();
    await expect(controller.get('wrong')).rejects.toThrow(ForbiddenException);
    await expect(controller.set({ stepMin: 30 }, 'wrong')).rejects.toThrow(
      ForbiddenException,
    );
    expect(prisma.bookingSetting.upsert).not.toHaveBeenCalled();
  });

  it('GET без настройки — 60', async () => {
    const { controller } = makeController();
    await expect(controller.get(ADMIN_KEY)).resolves.toEqual({ stepMin: 60 });
  });

  it('GET с сохранённым 15 — 15', async () => {
    const { controller } = makeController('15');
    await expect(controller.get(ADMIN_KEY)).resolves.toEqual({ stepMin: 15 });
  });

  it('PUT 30 — upsert и ответ 30', async () => {
    const { controller, prisma } = makeController();
    await expect(controller.set({ stepMin: 30 }, ADMIN_KEY)).resolves.toEqual({
      stepMin: 30,
    });
    expect(prisma.bookingSetting.upsert).toHaveBeenCalledTimes(1);
  });
});
