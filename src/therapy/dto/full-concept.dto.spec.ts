// Тело PUT «Полной концептуализации» — тем же пайпом, что в приложении.
import 'reflect-metadata';
import { ValidationPipe } from '@nestjs/common';
import { FullConceptSaveDto } from './full-concept.dto';

const pipe = new ValidationPipe({ whitelist: true, transform: true });
const check = (body: object) =>
  pipe.transform(body, { type: 'body', metatype: FullConceptSaveDto });
const person = { age: '34' };
const base = '2026-01-01T00:00:00.000Z';

describe('FullConceptSaveDto', () => {
  it('первая запись (null) и правка с версией проходят', async () => {
    for (const baseVersion of [null, base])
      await expect(
        check({ baseVersion, patch: { person } }),
      ).resolves.toMatchObject({ baseVersion, patch: { person } });
  });

  it.each([
    ['нет версии', { patch: { person } }],
    ['версия — не дата', { baseVersion: 'вчера', patch: { person } }],
    ['нет patch', { baseVersion: null }],
    ['patch — список', { baseVersion: null, patch: [] }],
    ['patch — строка', { baseVersion: null, patch: 'x' }],
    ['глава не объект', { baseVersion: null, patch: { person: 'x' } }],
    [
      'строка длиннее предела',
      { baseVersion: null, patch: { person: { age: 'я'.repeat(201) } } },
    ],
    [
      'список длиннее предела',
      {
        baseVersion: null,
        patch: { life: { problems: Array(9).fill({ id: 'p' }) } },
      },
    ],
    [
      'оценка вне шкалы',
      {
        baseVersion: null,
        patch: { roots: { needs: { play: { score: 6 } } } },
      },
    ],
  ])('%s — 400', async (_n, body) => {
    await expect(check(body)).rejects.toMatchObject({ status: 400 });
  });

  it('в отказе — путь поля, без содержимого', async () => {
    const age = 'секрет'.repeat(40);
    const error = (await check({
      baseVersion: null,
      patch: { person: { age } },
    }).catch((e: unknown) => e)) as { response: { message: string[] } };
    const message = error.response.message.join(' ');
    expect(message).toContain('patch.person.age');
    expect(message).not.toContain('секрет');
  });
});
