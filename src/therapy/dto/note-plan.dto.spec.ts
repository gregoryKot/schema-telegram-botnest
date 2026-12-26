import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { CreateSessionNoteDto } from './client-data.dto';

const errors = (planTechniques: unknown) =>
  validateSync(
    plainToInstance(CreateSessionNoteDto, {
      date: '2026-01-05',
      text: 'x',
      planTechniques,
    }),
    { whitelist: true, forbidNonWhitelisted: true },
  ).map((e) => e.property);

const ok = {
  text: 'Стулья',
  sourceAddress: 'technique:chairwork/summary',
  rubric: 'session',
};

describe('CreateSessionNoteDto.planTechniques', () => {
  it('принимает заготовку техники и отсутствие поля', () => {
    expect(errors([ok])).toEqual([]);
    expect(errors(undefined)).toEqual([]);
  });

  it.each([
    { ...ok, text: '  ' },
    { ...ok, text: 'я'.repeat(10_000) },
    { ...ok, sourceAddress: 'mode:vulnerable_child/cognitive' },
    { ...ok, sourceAddress: 'technique:chairwork' },
    { ...ok, rubric: 'other' },
  ])('режет чужое: %#', (bad) => {
    expect(errors([bad])).toEqual(['planTechniques']);
  });
});
