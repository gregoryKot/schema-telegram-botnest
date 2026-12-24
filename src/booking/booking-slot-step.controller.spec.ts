import { BookingSlotStepController } from './booking-slot-step.controller';
import { SlotStepService } from './slot-step.service';

function makeController(stored: string | null = null) {
  const prisma = {
    bookingSetting: {
      findUnique: jest.fn(async () => (stored ? { value: stored } : null)),
      upsert: jest.fn(async () => undefined),
    },
  };
  return {
    controller: new BookingSlotStepController(
      new SlotStepService(prisma as any),
    ),
    prisma,
  };
}

describe('BookingSlotStepController', () => {
  it('GET без настройки — 60', async () => {
    const { controller } = makeController();
    await expect(controller.get()).resolves.toEqual({ stepMin: 60 });
  });

  it('GET с сохранённым 15 — 15', async () => {
    const { controller } = makeController('15');
    await expect(controller.get()).resolves.toEqual({ stepMin: 15 });
  });

  it('PUT 30 — upsert и ответ 30', async () => {
    const { controller, prisma } = makeController();
    await expect(controller.set({ stepMin: 30 })).resolves.toEqual({
      stepMin: 30,
    });
    expect(prisma.bookingSetting.upsert).toHaveBeenCalledTimes(1);
  });
});
