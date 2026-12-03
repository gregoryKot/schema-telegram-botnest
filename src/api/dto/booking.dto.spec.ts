// BookingDto (аудит 2026-08-14, правило №6): заменил локальный interface на
// публичном эндпоинте POST /api/booking. Проверяем, что нестроковое name
// (раньше — необработанный TypeError на .trim(), 500) даёт чистый отказ
// валидации, и что без отметок согласия заявка не принимается.
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { BookingDto } from './booking.dto';

const VALID = {
  name: 'Аня',
  contact: '@anya_tg',
  message: 'Хочу записаться на консультацию',
  source: 'landing?ref=telegram',
  privacyAccepted: true,
  pdConsentAccepted: true,
  privacyDoc: '/privacy',
  pdConsentDoc: '/booking/consent',
};

async function errorsFor(body: Record<string, unknown>): Promise<string[]> {
  const dto = plainToInstance(BookingDto, body);
  const errs = await validate(dto, { whitelist: true });
  return errs.map((e) => e.property);
}

describe('BookingDto — рантайм-валидация публичного эндпоинта бронирования', () => {
  it('валидный полный payload проходит', async () => {
    await expect(errorsFor(VALID)).resolves.toEqual([]);
  });

  it('без согласий — отказ по каждому из четырёх полей (152-ФЗ, ч. 1 ст. 9)', async () => {
    await expect(errorsFor({})).resolves.toEqual([
      'privacyAccepted',
      'privacyDoc',
      'pdConsentAccepted',
      'pdConsentDoc',
    ]);
  });

  it('флаг согласия не true (false, строка "true") — отказ', async () => {
    for (const v of [false, 'true', 1]) {
      await expect(
        errorsFor({ ...VALID, privacyAccepted: v }),
      ).resolves.toContain('privacyAccepted');
      await expect(
        errorsFor({ ...VALID, pdConsentAccepted: v }),
      ).resolves.toContain('pdConsentAccepted');
    }
  });

  it('документ согласия: пустой или длиннее предела — отказ', async () => {
    await expect(errorsFor({ ...VALID, privacyDoc: '' })).resolves.toContain(
      'privacyDoc',
    );
    await expect(
      errorsFor({ ...VALID, pdConsentDoc: 'x'.repeat(65) }),
    ).resolves.toContain('pdConsentDoc');
  });

  it('name не строка (раньше TypeError 500 на .trim()) — отказ', async () => {
    await expect(errorsFor({ ...VALID, name: 42 })).resolves.toContain('name');
  });

  it('contact не строка — отказ', async () => {
    await expect(
      errorsFor({ ...VALID, contact: { tg: '@x' } }),
    ).resolves.toContain('contact');
  });

  it('мусорное поле срезается whitelist — валидное тело всё равно проходит', async () => {
    await expect(errorsFor({ ...VALID, admin: true })).resolves.toEqual([]);
  });

  it('channel: telegram/whatsapp/email проходят, неизвестный — отказ', async () => {
    for (const channel of ['telegram', 'whatsapp', 'max', 'email']) {
      await expect(errorsFor({ ...VALID, channel })).resolves.toEqual([]);
    }
    await expect(errorsFor({ ...VALID, channel: 'sms' })).resolves.toContain(
      'channel',
    );
  });
});
