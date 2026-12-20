import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { SetSlotStepDto } from './slot-step.dto';

const errorsFor = async (body: Record<string, unknown>) =>
  (await validate(plainToInstance(SetSlotStepDto, body))).map(
    (e) => e.property,
  );

describe('SetSlotStepDto', () => {
  it.each([15, 30, 60])('шаг %i проходит', async (stepMin) => {
    await expect(errorsFor({ stepMin })).resolves.toEqual([]);
  });

  it.each([[45], ['30'], [null], [undefined]])(
    'шаг %p — отказ',
    async (stepMin) => {
      await expect(errorsFor({ stepMin })).resolves.toEqual(['stepMin']);
    },
  );
});
