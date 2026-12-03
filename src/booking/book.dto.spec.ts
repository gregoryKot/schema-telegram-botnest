// Тест рантайм-валидации BookDto (аудит 2026-07, 2г): до DTO тело
// публичного платёжного эндпоинта проверялось только compile-time
// интерфейсом — рантайм пропускал что угодно.
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { BookDto } from './book.dto';

const VALID = {
  startsAt: '2026-07-13T09:00:00.000Z',
  durationMin: 50,
  type: 'SESSION_50',
  clientName: 'Мария',
  clientContact: '@maria',
  acceptedOffer: true,
  pdConsentAccepted: true,
  pdConsentDoc: '/booking/consent',
};

async function errorsFor(body: Record<string, unknown>): Promise<string[]> {
  const dto = plainToInstance(BookDto, body);
  const errs = await validate(dto, { whitelist: true });
  return errs.map((e) => e.property);
}

describe('BookDto — рантайм-валидация платёжного эндпоинта', () => {
  it('валидное тело проходит', async () => {
    await expect(errorsFor(VALID)).resolves.toEqual([]);
  });

  // C-9 (аудит 2026-10): анонимное тело не несёт Telegram-id. ValidationPipe
  // с whitelist молча срезает поле (не 400) — фронт, который ещё шлёт его,
  // не ломается, но значение до сервиса не доходит.
  it('clientTelegramId срезается whitelist-ом и ошибкой не считается', async () => {
    const dto = plainToInstance(BookDto, { ...VALID, clientTelegramId: 42 });
    const errs = await validate(dto, { whitelist: true });
    expect(errs).toEqual([]);
    expect(dto).not.toHaveProperty('clientTelegramId');
  });

  it('мусор вместо даты — отказ', async () => {
    await expect(
      errorsFor({ ...VALID, startsAt: 'not-a-date' }),
    ).resolves.toContain('startsAt');
  });

  it('длительность вне 15–180 — отказ', async () => {
    await expect(errorsFor({ ...VALID, durationMin: 600 })).resolves.toContain(
      'durationMin',
    );
    await expect(errorsFor({ ...VALID, durationMin: 1 })).resolves.toContain(
      'durationMin',
    );
  });

  it('несуществующий тип сессии — отказ', async () => {
    await expect(errorsFor({ ...VALID, type: 'HACK' })).resolves.toContain(
      'type',
    );
  });

  it('без имени/контакта/оферты — отказ', async () => {
    const props = await errorsFor({ startsAt: VALID.startsAt });
    expect(props).toEqual(
      expect.arrayContaining(['clientName', 'clientContact', 'acceptedOffer']),
    );
  });

  it('согласие на ПДн отдельно от оферты: без флага, с false или без документа — отказ', async () => {
    const { pdConsentAccepted: _f, ...noFlag } = VALID;
    await expect(errorsFor(noFlag)).resolves.toEqual(['pdConsentAccepted']);
    await expect(
      errorsFor({ ...VALID, pdConsentAccepted: false }),
    ).resolves.toEqual(['pdConsentAccepted']);
    await expect(errorsFor({ ...VALID, pdConsentDoc: '' })).resolves.toEqual([
      'pdConsentDoc',
    ]);
  });

  it('гигантское message — отказ (DoS/спам)', async () => {
    await expect(
      errorsFor({ ...VALID, message: 'x'.repeat(3000) }),
    ).resolves.toContain('message');
  });

  it('source: валидная строка проходит, сверхдлинная — отказ', async () => {
    await expect(
      errorsFor({
        ...VALID,
        source: 'kotlarewski.gr/#booking ← https://schemehappens.ru/',
      }),
    ).resolves.toEqual([]);
    await expect(
      errorsFor({ ...VALID, source: 'x'.repeat(201) }),
    ).resolves.toContain('source');
  });

  it('clientChannel: whatsapp проходит, неизвестный канал — отказ', async () => {
    await expect(
      errorsFor({ ...VALID, clientChannel: 'whatsapp' }),
    ).resolves.toEqual([]);
    await expect(
      errorsFor({ ...VALID, clientChannel: 'sms' }),
    ).resolves.toContain('clientChannel');
  });

  // Р5: явный выбор валюты — только код из списка; ValidationPipe отвечает 400.
  it.each(['RUB', 'ILS', 'EUR', 'USD'])(
    'currency: %s проходит',
    async (currency) => {
      await expect(errorsFor({ ...VALID, currency })).resolves.toEqual([]);
    },
  );

  it.each(['eur', 'GBP', '', 'EUR ', 5, { code: 'EUR' }])(
    'currency: %p — отказ',
    async (currency) => {
      await expect(errorsFor({ ...VALID, currency })).resolves.toContain(
        'currency',
      );
    },
  );
});
