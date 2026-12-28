import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { DIARY_FIELD_MAX } from '../../utils/text-limits';
import { HardDayPlanDto } from './hard-day-plan.dto';

const errorsOf = async (body: object) =>
  (await validate(plainToInstance(HardDayPlanDto, body))).map(
    (e) => e.property,
  );

describe('HardDayPlanDto', () => {
  it('принимает фразу с действиями и без них', async () => {
    expect(await errorsOf({ phrase: 'Я рядом', actions: [] })).toEqual([]);
    expect(
      await errorsOf({ phrase: 'Я рядом', actions: ['walk', 'breathe'] }),
    ).toEqual([]);
  });

  it('отклоняет пустую и длинную фразу, чужое действие и не массив', async () => {
    expect(await errorsOf({ phrase: '', actions: [] })).toEqual(['phrase']);
    expect(
      await errorsOf({
        phrase: 'а'.repeat(DIARY_FIELD_MAX + 1),
        actions: [],
      }),
    ).toEqual(['phrase']);
    expect(await errorsOf({ phrase: 'ок', actions: ['sleep'] })).toEqual([
      'actions',
    ]);
    expect(await errorsOf({ phrase: 'ок', actions: 'walk' })).toEqual([
      'actions',
    ]);
  });
});
