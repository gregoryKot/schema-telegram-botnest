// Ответы себе: userId только из req, пустой текст и кривой id до сервиса не доходят.
import { BadRequestException } from '@nestjs/common';
import { SelfAnswerController } from './self-answer.controller';
import type { SelfAnswerService } from '../bot/self-answer.service';

const req = { webUser: { userId: 5n } } as any;

function make() {
  const service = {
    getSelfAnswers: jest.fn().mockResolvedValue([]),
    createSelfAnswer: jest.fn().mockResolvedValue({ id: 1 }),
    deleteSelfAnswer: jest.fn().mockResolvedValue({ ok: true }),
  };
  const controller = new SelfAnswerController(
    service as unknown as SelfAnswerService,
  );
  return { controller, service };
}

describe('SelfAnswerController', () => {
  it('читает, пишет и удаляет с userId из req', async () => {
    const { controller, service } = make();
    await controller.getSelfAnswers(req);
    expect(service.getSelfAnswers).toHaveBeenCalledWith(5n);
    await controller.createSelfAnswer(
      req,
      { text: '  Мне можно отдохнуть  ', modeId: 'lonely_child' },
      'k1',
    );
    expect(service.createSelfAnswer).toHaveBeenCalledWith(
      5n,
      { text: 'Мне можно отдохнуть', modeId: 'lonely_child' },
      'k1',
    );
    await controller.deleteSelfAnswer(req, '7');
    expect(service.deleteSelfAnswer).toHaveBeenCalledWith(5n, 7);
  });

  it('пробелы вместо фразы и нечисловой id отклоняются', () => {
    const { controller, service } = make();
    expect(() => controller.createSelfAnswer(req, { text: '   ' })).toThrow(
      BadRequestException,
    );
    expect(() => controller.deleteSelfAnswer(req, 'abc')).toThrow(
      BadRequestException,
    );
    expect(service.createSelfAnswer).not.toHaveBeenCalled();
    expect(service.deleteSelfAnswer).not.toHaveBeenCalled();
  });
});
