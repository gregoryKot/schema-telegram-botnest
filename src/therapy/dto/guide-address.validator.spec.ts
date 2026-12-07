// «В план» из справочника: каждый вид адреса, который пишет сайт, проходит; мусор — 400.
import { BadRequestException, ValidationPipe } from '@nestjs/common';
import { CreatePlanItemsDto } from './plan.dto';
import { GUIDE_MARK_ARTICLE_KINDS } from '../guide-mark-address';

const pipe = new ValidationPipe({ whitelist: true });
const run = (sourceAddress: unknown) =>
  pipe.transform(
    { clientIds: ['1'], rubric: 'session', text: 'шаг', sourceAddress },
    { type: 'body', metatype: CreatePlanItemsDto },
  );

// Адреса из shared/src/schemaTherapy/guide/address/ — по одному на вид статьи.
const VALID: Record<(typeof GUIDE_MARK_ARTICLE_KINDS)[number], string[]> = {
  schema: [
    'schema:abandonment/cognitive',
    'schema:subjugation/coping.surrender',
  ],
  mode: ['mode:vulnerable_child/cognitive'],
  technique: ['technique:imagery_rescripting/steps'],
  note: ['note:first_sessions/points'],
  concern: ['concern:depression/inSession'],
  phase: ['phase:mode_order/tasks'],
  need: ['need:attachment/care'],
};

describe('CreatePlanItemsDto.sourceAddress', () => {
  it.each(Object.values(VALID).flat())('%s — проходит', async (address) => {
    await expect(run(address)).resolves.toMatchObject({
      sourceAddress: address,
    });
  });

  it('без адреса — проходит', async () => {
    await expect(run(undefined)).resolves.toBeDefined();
  });

  it.each([
    ['неизвестный вид', 'tab:safety/text'],
    ['без пути', 'schema:abandonment'],
    ['пустой путь', 'schema:abandonment/'],
    ['путь с точки', 'mode:vulnerable_child/.goal'],
    ['пробел', 'mode:vulnerable child/goal'],
    ['длиннее потолка', `mode:${'a'.repeat(200)}/goal`],
    ['не строка', 42],
  ])('%s — 400', async (_name, address) => {
    await expect(run(address)).rejects.toBeInstanceOf(BadRequestException);
  });
});
