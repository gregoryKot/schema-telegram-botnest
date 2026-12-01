// Покрывает DonationService.create() (валидация суммы, source, dev-путь без
// Robokassa, оплачиваемый путь с paymentUrl) и статический isDonationInvId —
// до этого теста покрыт был только markPaidByInvId.
import { Logger } from '@nestjs/common';
import { DonationService, DONATION_INVID_BASE } from './donation.service';

function makeService(opts: { robokassaEnabled: boolean; appUrl?: string }) {
  let nextId = 10;
  const rows: Record<number, any> = {};
  const prisma: any = {
    donation: {
      create: jest.fn(async ({ data }: any) => {
        const row = { id: nextId++, status: 'pending', ...data };
        rows[row.id] = row;
        return row;
      }),
      findUnique: jest.fn(async ({ where }: any) => rows[where.id] ?? null),
      updateMany: jest.fn(async ({ where, data }: any) => {
        const row = rows[where.id];
        if (!row || row.status === 'paid') return { count: 0 };
        Object.assign(row, data);
        return { count: 1 };
      }),
    },
  };
  const notify = {
    alertAdmin: jest.fn(async () => undefined),
    notifyAdminBoth: jest.fn(
      async (_h: { telegram: string; email: string }, _s: string) => undefined,
    ),
  };
  const robokassa = {
    enabled: opts.robokassaEnabled,
    buildPaymentUrl: jest.fn(
      (p: any) =>
        `https://auth.robokassa.ru/x?invId=${p.invId}&sum=${p.amount}`,
    ),
  };
  const config = {
    get: (k: string) => (k === 'APP_URL' ? opts.appUrl : undefined),
  };
  const service = new DonationService(
    prisma,
    robokassa as any,
    notify as any,
    config as any,
  );
  return { service, prisma, notify, robokassa, rows };
}

describe('DonationService.create — валидация суммы', () => {
  it.each([
    ['ниже минимума', 5],
    ['выше максимума', 100_001],
    ['не число', NaN],
  ])('отклоняет сумму: %s', async (_label, amount) => {
    const { service, prisma } = makeService({ robokassaEnabled: false });
    await expect(service.create({ amount })).rejects.toThrow(
      /Сумма должна быть/,
    );
    expect(prisma.donation.create).not.toHaveBeenCalled();
  });

  it('принимает граничные значения MIN и MAX', async () => {
    const { service } = makeService({ robokassaEnabled: false });
    await expect(service.create({ amount: 10 })).resolves.toMatchObject({
      paymentUrl: null,
    });
    await expect(service.create({ amount: 100_000 })).resolves.toMatchObject({
      paymentUrl: null,
    });
  });
});

describe('DonationService.create — Robokassa выключена (dev)', () => {
  it('создаёт донат и сразу помечает paid, возвращает paymentUrl: null', async () => {
    const { service, prisma, notify } = makeService({
      robokassaEnabled: false,
    });
    const result = await service.create({ amount: 300, comment: 'спасибо' });
    expect(result).toEqual({ id: expect.any(Number), paymentUrl: null });
    expect(prisma.donation.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: result.id, status: { not: 'paid' } },
        data: expect.objectContaining({ status: 'paid' }),
      }),
    );
    // markPaid шлёт админу карточку доната — подтверждает, что paid-путь реально прошёл.
    expect(notify.notifyAdminBoth).toHaveBeenCalledTimes(1);
    expect(notify.notifyAdminBoth.mock.calls[0][0].telegram).toContain('300 ₽');
  });

  it('source по умолчанию — "app", неизвестное значение source тоже схлопывается в "app"', async () => {
    const { service, prisma } = makeService({ robokassaEnabled: false });
    await service.create({ amount: 50, source: 'nonsense' as any });
    const created = prisma.donation.create.mock.calls[0][0].data;
    expect(created.source).toBe('app');
  });

  it('userId вошедшего донора записывается в строку, у анонима — null', async () => {
    const { service, prisma } = makeService({ robokassaEnabled: false });
    await service.create({ amount: 100, userId: 9n });
    await service.create({ amount: 100 });
    expect(prisma.donation.create.mock.calls[0][0].data.userId).toBe(9n);
    expect(prisma.donation.create.mock.calls[1][0].data.userId).toBeNull();
  });

  it('source: "game" сохраняется как есть', async () => {
    const { service, prisma } = makeService({ robokassaEnabled: false });
    await service.create({ amount: 50, source: 'game' });
    const created = prisma.donation.create.mock.calls[0][0].data;
    expect(created.source).toBe('game');
  });
});

describe('DonationService.create — Robokassa включена', () => {
  it('возвращает paymentUrl с корректным invId (DONATION_INVID_BASE + id) и не помечает paid сразу', async () => {
    const { service, prisma, robokassa } = makeService({
      robokassaEnabled: true,
      appUrl: 'schemehappens.ru',
    });
    const result = await service.create({ amount: 777, email: ' a@b.ru ' });
    expect(result.paymentUrl).toContain(
      String(DONATION_INVID_BASE + result.id),
    );
    expect(prisma.donation.updateMany).not.toHaveBeenCalled();
    const call = robokassa.buildPaymentUrl.mock.calls[0][0];
    expect(call.invId).toBe(DONATION_INVID_BASE + result.id);
    expect(call.amount).toBe(777);
    expect(call.email).toBe('a@b.ru'); // trimmed
    expect(call.successUrl).toBe('https://schemehappens.ru/donate?donation=ok');
    expect(call.failUrl).toBe('https://schemehappens.ru/donate?donation=fail');
  });

  it('email отсутствует — buildPaymentUrl вызывается без email', async () => {
    const { service, robokassa } = makeService({ robokassaEnabled: true });
    await service.create({ amount: 100 });
    const call = robokassa.buildPaymentUrl.mock.calls[0][0];
    expect(call.email).toBeUndefined();
  });

  // Фейк create() сам подставлял status: 'pending', поэтому статус из кода
  // (мутант `status: ''`) и описание платежа не проверял никто. Статус —
  // то, по чему markPaid отличает неоплаченный донат; описание человек видит
  // на форме Robokassa и в выписке.
  it('донат записывается в статусе pending, а платёж — с описанием проекта', async () => {
    const { service, prisma, robokassa } = makeService({
      robokassaEnabled: true,
    });
    await service.create({ amount: 300 });
    const { data } = prisma.donation.create.mock.calls[0][0];
    expect(data.status).toBe('pending');
    expect(robokassa.buildPaymentUrl.mock.calls[0][0].desc).toBe(
      'Поддержка проекта SchemeHappens',
    );
  });

  it('адрес возврата берётся из APP_URL, без него — канонический хост', async () => {
    const staging = makeService({
      robokassaEnabled: true,
      appUrl: 'https://staging.example.test',
    });
    await staging.service.create({ amount: 300 });
    expect(staging.robokassa.buildPaymentUrl.mock.calls[0][0].successUrl).toBe(
      'https://staging.example.test/donate?donation=ok',
    );

    const bare = makeService({ robokassaEnabled: true });
    await bare.service.create({ amount: 300 });
    expect(bare.robokassa.buildPaymentUrl.mock.calls[0][0].successUrl).toBe(
      'https://schemehappens.ru/donate?donation=ok',
    );
  });
});

// email/comment попадают дальше в текст DM админу (markPaid) — их точное
// сохранение (trim, схлопывание пустоты в null, а не в '') mutation-тестирование
// поймало как дыру: без этого теста `dto.email?.trim() || null` можно было
// заменить на `dto.email` (без trim) или на всегда-true/false ветку тернарника
// незаметно для сюит.
describe('DonationService.create — email/comment: trim и схлопывание в null (кормят DM администратора)', () => {
  it('email и comment сохраняются trimmed', async () => {
    const { service, prisma } = makeService({ robokassaEnabled: false });
    await service.create({
      amount: 50,
      email: '  a@b.ru  ',
      comment: '  привет  ',
    });
    const created = prisma.donation.create.mock.calls[0][0].data;
    expect(created.email).toBe('a@b.ru');
    expect(created.comment).toBe('привет');
  });

  it('пустая строка/только пробелы — null, а не ""', async () => {
    const { service, prisma } = makeService({ robokassaEnabled: false });
    await service.create({ amount: 50, email: '   ', comment: '' });
    const created = prisma.donation.create.mock.calls[0][0].data;
    expect(created.email).toBeNull();
    expect(created.comment).toBeNull();
  });

  it('email/comment не переданы вовсе — тоже null', async () => {
    const { service, prisma } = makeService({ robokassaEnabled: false });
    await service.create({ amount: 50 });
    const created = prisma.donation.create.mock.calls[0][0].data;
    expect(created.email).toBeNull();
    expect(created.comment).toBeNull();
  });
});

// Щит, волна 2б (docs/SHIELD_PROMPT.md, «Известные дыры»): DonationService
// не имел ни одного try/catch — падение самого INSERT'а улетало наверх
// молча, никто не узнавал. Проба (описана в отчёте агента) подтвердила: без
// this.notify.alertAdmin() в catch-блоке тест ниже красный — мутант,
// который раньше выживал бы.
describe('DonationService.create — падение записи в БД не молчит (щит, волна 2б)', () => {
  it('prisma.donation.create() бросает → алерт админу (тот же канал notify.alertAdmin) и исключение ПРОБРАСЫВАЕТСЯ (не глотается тихим успехом)', async () => {
    const error = jest.spyOn(Logger.prototype, 'error').mockImplementation();
    const { service, prisma, notify } = makeService({
      robokassaEnabled: false,
    });
    prisma.donation.create.mockRejectedValueOnce(
      new Error('connection terminated'),
    );

    await expect(service.create({ amount: 300 })).rejects.toThrow(
      'connection terminated',
    );

    expect(notify.alertAdmin).toHaveBeenCalledTimes(1);
    const text = notify.alertAdmin.mock.calls[0][0];
    expect(text).toContain('не создался');
    expect(text).toContain('300 ₽');
    // Владельцу — что делать дальше, а не только факт ошибки.
    expect(text).toContain('Запись не сохранилась, проверьте вручную');
    // error() — второй канал (AlertLogger → DM): стабильный текст + причина.
    expect(error).toHaveBeenCalledWith(
      'Donation create() DB write failed: connection terminated',
    );
    error.mockRestore();
  });

  it('успешное создание — алерт про ошибку БД НЕ вызывается (только штатная карточка markPaid, если применимо)', async () => {
    const { service, notify } = makeService({ robokassaEnabled: false });
    await service.create({ amount: 300 });

    const dbFailureAlerts = notify.alertAdmin.mock.calls.filter(([text]) =>
      String(text).includes('не создался'),
    );
    expect(dbFailureAlerts).toHaveLength(0);
  });

  it('Robokassa включена (без dev-домарки paid) — падение create() тоже алертит и пробрасывает', async () => {
    const { service, prisma, notify } = makeService({
      robokassaEnabled: true,
    });
    prisma.donation.create.mockRejectedValueOnce(new Error('DB down'));

    await expect(service.create({ amount: 500 })).rejects.toThrow('DB down');
    expect(notify.alertAdmin).toHaveBeenCalledTimes(1);
  });
});

describe('DonationService.isDonationInvId', () => {
  it('true на границах диапазона [BASE, 2e9)', () => {
    expect(DonationService.isDonationInvId(DONATION_INVID_BASE)).toBe(true);
    expect(DonationService.isDonationInvId(1_999_999_999)).toBe(true);
  });

  it('false ниже BASE и на верхней границе/выше', () => {
    expect(DonationService.isDonationInvId(DONATION_INVID_BASE - 1)).toBe(
      false,
    );
    expect(DonationService.isDonationInvId(2_000_000_000)).toBe(false);
  });
});
