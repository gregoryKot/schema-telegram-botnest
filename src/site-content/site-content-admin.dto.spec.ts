// DTO админ-эндпоинта фото (правило №6 CLAUDE.md).
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { HeroPhotoDto } from './site-content-admin.dto';

async function errorsFor(
  cls: new () => object,
  body: Record<string, unknown>,
): Promise<string[]> {
  const dto = plainToInstance(cls, body);
  const errs = await validate(dto, { whitelist: true });
  return errs.map((e) => e.property);
}

describe('HeroPhotoDto', () => {
  it('dataUri не строка — отказ', async () => {
    await expect(errorsFor(HeroPhotoDto, { dataUri: 123 })).resolves.toContain(
      'dataUri',
    );
  });
});
