// План на трудный день: userId только из req, пробелы вместо фразы до сервиса не доходят.
import { BadRequestException } from '@nestjs/common';
import { HardDayPlanController } from './hard-day-plan.controller';
import type { HardDayPlanService } from '../bot/hard-day-plan.service';

const req = { webUser: { userId: 5n } } as any;

function make() {
  const service = {
    getPlan: jest.fn().mockResolvedValue(null),
    savePlan: jest.fn().mockResolvedValue({ phrase: 'Я рядом' }),
    deletePlan: jest.fn().mockResolvedValue({ count: 1 }),
  };
  const controller = new HardDayPlanController(
    service as unknown as HardDayPlanService,
  );
  return { controller, service };
}

describe('HardDayPlanController', () => {
  it('читает, сохраняет и удаляет с userId из req', async () => {
    const { controller, service } = make();
    await controller.getPlan(req);
    expect(service.getPlan).toHaveBeenCalledWith(5n);
    await controller.savePlan(req, {
      phrase: '  Я рядом  ',
      actions: ['walk'],
    });
    expect(service.savePlan).toHaveBeenCalledWith(5n, {
      phrase: 'Я рядом',
      actions: ['walk'],
    });
    await controller.deletePlan(req);
    expect(service.deletePlan).toHaveBeenCalledWith(5n);
  });

  it('пробелы вместо фразы отклоняются', () => {
    const { controller, service } = make();
    expect(() =>
      controller.savePlan(req, { phrase: '   ', actions: [] }),
    ).toThrow(BadRequestException);
    expect(service.savePlan).not.toHaveBeenCalled();
  });
});
