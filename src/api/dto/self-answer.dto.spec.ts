import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { DIARY_FIELD_MAX } from '../../utils/text-limits';
import { SelfAnswerDto } from './self-answer.dto';

const errorsOf = async (body: object) =>
  (await validate(plainToInstance(SelfAnswerDto, body))).map((e) => e.property);

describe('SelfAnswerDto', () => {
  it('принимает фразу с частью и без неё', async () => {
    expect(await errorsOf({ text: 'Мне можно отдохнуть' })).toEqual([]);
    expect(
      await errorsOf({ text: 'Мне можно', modeId: 'lonely_child' }),
    ).toEqual([]);
  });

  it('отклоняет пустую, слишком длинную фразу и длинный modeId', async () => {
    expect(await errorsOf({ text: '' })).toEqual(['text']);
    expect(await errorsOf({ text: 'а'.repeat(DIARY_FIELD_MAX + 1) })).toEqual([
      'text',
    ]);
    expect(await errorsOf({ text: 'ок', modeId: 'x'.repeat(65) })).toEqual([
      'modeId',
    ]);
  });
});
