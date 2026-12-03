// /zayavki (фолбэк-доступ к заявкам терапевта) и /broadcast (массовая
// рассылка админа) на TelegramAdminService. Перенесено из
// telegram.service.broadcast.spec.ts при выносе админ-хендлеров в отдельный
// сервис (правило №10 CLAUDE.md — лимит размера файла). /zv, /stats,
// /testdonate — telegram.admin.service.spec.ts; treq —
// telegram.admin.service.treq.spec.ts.
import { Logger } from '@nestjs/common';
import { TelegramAdminService } from './telegram.admin.service';
import {
  makeFakeBot,
  runAction,
  runCommand,
} from './telegram.test-helpers.spec';
import { AccountService } from '../bot/account.service';
import { createFakeTable } from '../test-support/fake-prisma.spec-helper';
import { PII, expectNoMarkers } from '../test-support/pii-markers';

/** Условие where фейка: status (строка или in), limited.gt, OR. */
function matches(r: Record<string, any>, w: any): boolean {
  if (w.OR && !w.OR.some((o: any) => matches(r, o))) return false;
  const st = w.status;
  if (typeof st === 'string' && r.status !== st) return false;
  if (st?.in && !st.in.includes(r.status)) return false;
  if (w.limited?.gt !== undefined && !(r.limited > w.limited.gt)) return false;
  return true;
}

/** Мини-фейк BroadcastRun: updateMany с условием, как условный UPDATE. */
function makeRunsPrisma() {
  const rows = new Map<string, Record<string, any>>();
  let n = 0;
  const broadcastRun = {
    create: jest.fn(async ({ data }: any) => {
      const id = `00000000-0000-4000-8000-${String(++n).padStart(12, '0')}`;
      rows.set(id, {
        id,
        status: 'pending',
        sent: 0,
        failed: 0,
        skipped: 0,
        limited: 0,
        cursor: null,
        ...data,
      });
      return { id };
    }),
    updateMany: jest.fn(async ({ where, data }: any) => {
      const r = rows.get(where.id);
      if (!r || !matches(r, where)) return { count: 0 };
      Object.assign(r, data);
      return { count: 1 };
    }),
    update: jest.fn(async ({ where, data }: any) =>
      Object.assign(rows.get(where.id)!, data),
    ),
    findUnique: jest.fn(async ({ where }: any) => rows.get(where.id) ?? null),
    findUniqueOrThrow: jest.fn(async ({ where }: any) => rows.get(where.id)!),
    findFirst: jest.fn(
      async ({ where }: any) =>
        [...rows.values()].reverse().find((r) => matches(r, where)) ?? null,
    ),
  };
  return { prisma: { broadcastRun } as never, rows, broadcastRun };
}

/** Команда, затем «Отправить» на её предпросмотре; ctx нажатия (туда придёт итог). */
async function sendBroadcast(fakeBot: any, text: string, from = 999) {
  const cmd = await runCommand(fakeBot, 'broadcast', {
    from: { id: from },
    message: { text: `/broadcast ${text}` },
  });
  const kb = cmd.reply.mock.calls[0][1].reply_markup.inline_keyboard[0];
  return runAction(fakeBot, kb[0].callback_data, { from: { id: from } });
}

const OLD_ADMIN_ID = process.env.ADMIN_ID;

function makeDeps(overrides: Record<string, any> = {}) {
  const adminStatsService = { ...overrides.adminStatsService };
  const statsReport = { ...overrides.statsReport };
  const healthyAdultService = { ...overrides.healthyAdultService };
  const accountService = {
    getBroadcastUserIds: jest.fn().mockResolvedValue([]),
    markUserBlocked: jest.fn().mockResolvedValue(undefined),
    canonicalUserId: jest.fn((id: number | bigint) =>
      Promise.resolve(BigInt(id)),
    ),
    // Адрес в Telegram по умолчанию равен userId — так выглядит пользователь
    // бота без отдельного веб-входа. Спек, которому нужен другой расклад
    // (слитый аккаунт, веб-only), переопределяет это через overrides.
    telegramIdsFor: jest.fn((ids: bigint[]) =>
      Promise.resolve(new Map(ids.map((id) => [String(id), id]))),
    ),
    ...overrides.accountService,
  };
  const therapistRequestService = {
    listPending: jest.fn().mockResolvedValue([]),
    ...overrides.therapistRequestService,
  };
  const publisher = { ...overrides.publisher };
  const channelCheck = { ...overrides.channelCheck };
  const fakeBot = makeFakeBot();
  const runs = makeRunsPrisma();
  const service = new TelegramAdminService(
    fakeBot.bot,
    adminStatsService,
    statsReport,
    healthyAdultService,
    accountService,
    therapistRequestService,
    publisher,
    channelCheck,
    runs.prisma,
  );
  return { service, fakeBot, accountService, therapistRequestService, runs };
}

beforeEach(() => {
  jest.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
});

afterEach(() => {
  jest.restoreAllMocks();
  if (OLD_ADMIN_ID === undefined) delete process.env.ADMIN_ID;
  else process.env.ADMIN_ID = OLD_ADMIN_ID;
});

describe('TelegramAdminService — /zayavki (только админ, фолбэк-доступ к заявкам)', () => {
  it('не-админ получает отказ, listPending не вызывается', async () => {
    process.env.ADMIN_ID = '999';
    const { service, fakeBot, therapistRequestService } = makeDeps();
    service.onModuleInit();
    const ctx = await runCommand(fakeBot, 'zayavki', { from: { id: 1 } });
    expect(ctx.reply).toHaveBeenCalledWith('Только админ');
    expect(therapistRequestService.listPending).not.toHaveBeenCalled();
  });

  it('нет заявок — сообщение "Заявок нет", без карточек', async () => {
    process.env.ADMIN_ID = '999';
    const { service, fakeBot } = makeDeps();
    service.onModuleInit();
    const ctx = await runCommand(fakeBot, 'zayavki', { from: { id: 999 } });
    expect(ctx.reply).toHaveBeenCalledWith(
      expect.stringContaining('Заявок на роль терапевта нет'),
    );
  });

  it('есть заявки — карточка: номер, дата подачи и Approve/Reject, без данных заявителя', async () => {
    process.env.ADMIN_ID = '999';
    const { service, fakeBot } = makeDeps({
      therapistRequestService: {
        listPending: jest.fn().mockResolvedValue([
          {
            id: 5,
            userId: PII.telegramId,
            fullName: PII.name,
            qualification: PII.qualification,
            contacts: PII.contact,
            message: PII.message,
            createdAt: new Date('2026-11-13T12:04:00Z'),
          },
        ]),
      },
    });
    service.onModuleInit();
    const ctx = await runCommand(fakeBot, 'zayavki', { from: { id: 999 } });
    const [text, opts] = ctx.reply.mock.calls[0];
    expect(text).toContain('Заявка на роль терапевта #5');
    expect(text).toContain('Подана: 13.11.2026, 15:04 МСК');
    expectNoMarkers(text, opts.reply_markup);
    const buttons = opts.reply_markup.inline_keyboard[0];
    expect(buttons).toEqual([
      { text: '✅ Approve', callback_data: 'treq:approve:5' },
      { text: '❌ Reject', callback_data: 'treq:reject:5' },
    ]);
  });
});

describe('TelegramAdminService — /broadcast (только админ)', () => {
  it('не-админ получает отказ, рассылка не запускается', async () => {
    process.env.ADMIN_ID = '999';
    const { service, fakeBot, accountService } = makeDeps();
    service.onModuleInit();
    const ctx = await runCommand(fakeBot, 'broadcast', {
      from: { id: 1 },
      message: { text: '/broadcast привет' },
    });
    expect(ctx.reply).toHaveBeenCalledWith('⛔ Нет доступа');
    expect(accountService.getBroadcastUserIds).not.toHaveBeenCalled();
  });

  it('админ без текста — подсказка формата, рассылка не запускается', async () => {
    process.env.ADMIN_ID = '999';
    const { service, fakeBot, accountService } = makeDeps();
    service.onModuleInit();
    const ctx = await runCommand(fakeBot, 'broadcast', {
      from: { id: 999 },
      message: { text: '/broadcast' },
    });
    expect(ctx.reply).toHaveBeenCalledWith(
      expect.stringContaining('/broadcast <сообщение>'),
    );
    expect(accountService.getBroadcastUserIds).not.toHaveBeenCalled();
  });

  it('успех + перманентная ошибка (403) — считает sent/failed раздельно, блокирует юзера', async () => {
    process.env.ADMIN_ID = '999';
    const { service, fakeBot, accountService } = makeDeps({
      accountService: {
        getBroadcastUserIds: jest.fn().mockResolvedValue([1n, 2n]),
      },
    });
    service.onModuleInit();
    // Рассылка шлёт через sendBounded (callApi с сигналом отмены, #681).
    const callApi = fakeBot.telegram.callApi;
    callApi
      .mockResolvedValueOnce(undefined)
      .mockRejectedValueOnce({ response: { error_code: 403 } });
    const ctx = await sendBroadcast(fakeBot, 'всем привет');
    await service.broadcast.current; // рассылка идёт фоном
    expect(callApi).toHaveBeenCalledWith(
      'sendMessage',
      { chat_id: 1, text: 'всем привет', parse_mode: undefined },
      expect.objectContaining({ signal: expect.anything() }),
    );
    expect(accountService.markUserBlocked).toHaveBeenCalledWith(2n);
    const summary = ctx.reply.mock.calls.at(-1)![0];
    expect(summary).toContain('1 доставлено');
    expect(summary).toContain('1 ошибок');
  }, 10_000);

  it('markUserBlocked падает — рассылка всё равно завершается и сбой попадает в лог', async () => {
    process.env.ADMIN_ID = '999';
    const dbError = new Error('db down');
    const { service, fakeBot, accountService } = makeDeps({
      accountService: {
        getBroadcastUserIds: jest.fn().mockResolvedValue([2n]),
        markUserBlocked: jest.fn().mockRejectedValue(dbError),
      },
    });
    service.onModuleInit();
    const warnSpy = jest
      .spyOn(Logger.prototype, 'warn')
      .mockImplementation(() => undefined);
    fakeBot.telegram.callApi.mockRejectedValueOnce({
      response: { error_code: 403 },
    });
    const ctx = await sendBroadcast(fakeBot, 'всем привет');
    await service.broadcast.current; // рассылка идёт фоном
    expect(accountService.markUserBlocked).toHaveBeenCalledWith(2n);
    expect(warnSpy).toHaveBeenCalledWith('markUserBlocked failed', dbError);
    const summary = ctx.reply.mock.calls.at(-1)![0];
    expect(summary).toContain('1 ошибок');
  }, 10_000);
});

// Регресс (docs/open/backend.md): рассылка шла внутри обработчика команды, а
// Telegraf обрывает его через 90 с (handlerTimeout) — при паузе 50 мс это
// ~1800 адресатов. Теперь обработчик только запускает рассылку.
describe('TelegramAdminService — /broadcast идёт фоном', () => {
  it('обработчик возвращается до конца рассылки; итог приходит после', async () => {
    process.env.ADMIN_ID = '999';
    const { service, fakeBot } = makeDeps({
      accountService: {
        getBroadcastUserIds: jest.fn().mockResolvedValue([1n]),
      },
    });
    service.onModuleInit();
    let deliver!: () => void;
    fakeBot.telegram.callApi.mockImplementationOnce(
      () => new Promise<void>((r) => (deliver = r)),
    );
    const ctx = await sendBroadcast(fakeBot, 'привет');
    // отправка ещё висит, а обработчик уже вернулся
    expect(service.broadcast.current).not.toBeNull();
    expect(ctx.reply.mock.calls.flat().join()).not.toContain('Готово');
    await new Promise((r) => setImmediate(r));
    deliver();
    await service.broadcast.current;
    expect(ctx.reply.mock.calls.at(-1)![0]).toContain('1 доставлено');
    expect(service.broadcast.current).toBeNull();
  }, 10_000);

  it('вторая /broadcast, пока идёт первая, не запускает рассылку повторно', async () => {
    process.env.ADMIN_ID = '999';
    const { service, fakeBot } = makeDeps({
      accountService: {
        getBroadcastUserIds: jest.fn().mockResolvedValue([1n]),
      },
    });
    service.onModuleInit();
    let deliver!: () => void;
    fakeBot.telegram.callApi.mockImplementationOnce(
      () => new Promise<void>((r) => (deliver = r)),
    );
    await sendBroadcast(fakeBot, 'привет');
    const second = await sendBroadcast(fakeBot, 'привет');
    expect(second.reply).toHaveBeenCalledWith(
      expect.stringContaining('Предыдущая рассылка ещё идёт'),
    );
    await new Promise((r) => setImmediate(r));
    deliver();
    await service.broadcast.current;
    // контроль: одна отправка на одного адресата, не две
    expect(fakeBot.telegram.callApi).toHaveBeenCalledTimes(1);
  }, 10_000);
});

// Шов рассылки (правило №14): настоящий AccountService над фейковой Prisma,
// а не мок telegramIdsFor «id -> id». Раньше путь «веб-номер + привязка
// AuthProvider -> chat_id» в рассылке тестом не проходился, а между базой и
// отправкой userId дважды превращался Number -> BigInt (аудит 2026-10, X-1).
describe('TelegramAdminService — /broadcast на настоящем AccountService', () => {
  const OLD_BOT_ID = 42n; // старый пользователь бота: номер == chat_id
  const WEB_LINKED = 1_234_567_890_123_457n; // веб-номер + Telegram '555'
  const WEB_ONLY = 2_000_000_000_000_001n; // веб-номер без привязки
  const ABOVE_2_53 = 2n ** 53n + 1n; // Number() даёт ...992 — другой человек
  const NO_CONSENT = 43n; // не принял условия — рассылки нет (РКН №08-1063539)
  const NOTIFY_OFF = 44n; // выключил «Напоминания» — рассылки нет (цель 2 политики)

  function makeReal() {
    const user = createFakeTable([
      ...[OLD_BOT_ID, WEB_LINKED, WEB_ONLY, ABOVE_2_53].map((id) => ({
        id,
        disclaimerAccepted: true,
        notifyEnabled: true,
      })),
      { id: NO_CONSENT, disclaimerAccepted: false, notifyEnabled: true },
      { id: NOTIFY_OFF, disclaimerAccepted: true, notifyEnabled: false },
    ]);
    user.updateMany.mockImplementation(() => ({ count: 1 }));
    const authProvider = createFakeTable([
      { id: 1, provider: 'telegram', providerId: '555', userId: WEB_LINKED },
      { id: 2, provider: 'telegram', providerId: '777', userId: ABOVE_2_53 },
    ]);
    const prisma = { user, authProvider } as never;
    const real = new AccountService(prisma);
    // makeDeps разворачивает overrides спредом, а методы класса лежат на
    // прототипе — отдаём их привязанными, логика остаётся настоящей.
    const accountService = {
      getBroadcastUserIds: () => real.getBroadcastUserIds(),
      telegramIdsFor: (ids: bigint[]) => real.telegramIdsFor(ids),
      markUserBlocked: jest.fn((id: bigint) => real.markUserBlocked(id)),
    };
    return { accountService, user };
  }

  it('адресует по привязке, а не по userId; id > 2^53 не округляется; без чата — в пропущенные; без согласия или с выключенными «Напоминаниями» — мимо', async () => {
    process.env.ADMIN_ID = '999';
    const { accountService } = makeReal();
    const { service, fakeBot } = makeDeps({ accountService });
    service.onModuleInit();
    const ctx = await sendBroadcast(fakeBot, 'привет');
    await service.broadcast.current; // рассылка идёт фоном
    const sentTo = fakeBot.telegram.callApi.mock.calls.map(
      (c) => (c[1] as { chat_id: number }).chat_id,
    );
    expect(sentTo).toEqual([42, 555, 777]);
    const summary = ctx.reply.mock.calls.at(-1)![0];
    expect(summary).toContain('3 доставлено');
    expect(summary).toContain('1 без чата в Telegram');
  }, 10_000);

  it('403 у получателя с id > 2^53 — markUserBlocked получает тот же bigint', async () => {
    process.env.ADMIN_ID = '999';
    const { accountService } = makeReal();
    const { service, fakeBot } = makeDeps({ accountService });
    service.onModuleInit();
    fakeBot.telegram.callApi.mockImplementation(
      (_m: string, p: { chat_id: number }) =>
        p.chat_id === 777
          ? Promise.reject(
              Object.assign(new Error('Forbidden'), {
                response: { error_code: 403 },
              }),
            )
          : Promise.resolve(undefined),
    );
    await sendBroadcast(fakeBot, 'привет');
    await service.broadcast.current; // рассылка идёт фоном
    expect(accountService.markUserBlocked).toHaveBeenCalledTimes(1);
    expect(accountService.markUserBlocked).toHaveBeenCalledWith(ABOVE_2_53);
  }, 10_000);
});

describe('TelegramAdminService — /broadcast с подтверждением', () => {
  function setup() {
    process.env.ADMIN_ID = '999';
    const t = makeDeps({
      accountService: {
        getBroadcastUserIds: jest.fn().mockResolvedValue([1n, 2n]),
      },
    });
    t.service.onModuleInit();
    return t;
  }
  const cmd = (text = 'привет') => ({
    from: { id: 999 },
    message: { text: `/broadcast ${text}` },
  });

  it('команда без подтверждения ничего не шлёт: предпросмотр, число получателей, две кнопки', async () => {
    const { fakeBot, runs } = setup();
    const ctx = await runCommand(fakeBot, 'broadcast', cmd());
    const [text, opts] = ctx.reply.mock.calls[0];
    expect(text).toContain('привет');
    expect(text).toContain('2');
    expect(opts.reply_markup.inline_keyboard[0]).toHaveLength(2);
    expect(fakeBot.telegram.callApi).not.toHaveBeenCalled();
    expect([...runs.rows.values()][0].status).toBe('pending');
  });

  it('подтверждение шлёт один раз, итог записан; второе подтверждение не шлёт', async () => {
    const { service, fakeBot, runs } = setup();
    const c = await runCommand(fakeBot, 'broadcast', cmd());
    const data =
      c.reply.mock.calls[0][1].reply_markup.inline_keyboard[0][0].callback_data;
    await runAction(fakeBot, data, { from: { id: 999 } });
    await service.broadcast.current;
    expect(fakeBot.telegram.callApi).toHaveBeenCalledTimes(2);
    expect([...runs.rows.values()][0]).toMatchObject({
      status: 'done',
      sent: 2,
    });
    const again = await runAction(fakeBot, data, { from: { id: 999 } });
    expect(fakeBot.telegram.callApi).toHaveBeenCalledTimes(2);
    expect(again.reply.mock.calls[0][0]).toContain('уже отправлена');
  }, 10_000);

  it('отмена закрывает прогон: «Отправить» после неё не шлёт', async () => {
    const { fakeBot, runs } = setup();
    const c = await runCommand(fakeBot, 'broadcast', cmd());
    const [send, cancel] =
      c.reply.mock.calls[0][1].reply_markup.inline_keyboard[0];
    await runAction(fakeBot, cancel.callback_data, { from: { id: 999 } });
    await runAction(fakeBot, send.callback_data, { from: { id: 999 } });
    expect(fakeBot.telegram.callApi).not.toHaveBeenCalled();
    expect([...runs.rows.values()][0].status).toBe('cancelled');
  });

  it('не-админ на кнопке получает отказ, рассылка не уходит и прогон не тронут', async () => {
    const { fakeBot, runs } = setup();
    const c = await runCommand(fakeBot, 'broadcast', cmd());
    const data =
      c.reply.mock.calls[0][1].reply_markup.inline_keyboard[0][0].callback_data;
    const ctx = await runAction(fakeBot, data, { from: { id: 1 } });
    expect(ctx.answerCbQuery).toHaveBeenCalledWith('⛔ Нет доступа', {
      show_alert: true,
    });
    expect(fakeBot.telegram.callApi).not.toHaveBeenCalled();
    expect([...runs.rows.values()][0].status).toBe('pending');
  });
});

describe('TelegramAdminService — /broadcast_resume дошлёт остаток без дублей', () => {
  const limited = Object.assign(new Error('429'), {
    response: { error_code: 429, parameters: { retry_after: 3600 } },
  });
  const admin = { from: { id: 999 } };

  /** Адресаты вразнобой: курсор держится на сортировке по userId. */
  function setup() {
    process.env.ADMIN_ID = '999';
    const t = makeDeps({
      accountService: {
        getBroadcastUserIds: jest.fn().mockResolvedValue([3n, 1n, 4n, 2n]),
      },
    });
    t.service.onModuleInit();
    return t;
  }
  async function resume(fakeBot: any) {
    const c = await runCommand(fakeBot, 'broadcast_resume', admin);
    const [text, opts] = c.reply.mock.calls[0];
    return {
      text,
      data: opts?.reply_markup.inline_keyboard[0][0].callback_data,
    };
  }

  it('прервали на середине → дослали → каждый получил ровно одно; повтор не шлёт', async () => {
    const { service, fakeBot, runs } = setup();
    const sent: number[] = [];
    let block = true;
    fakeBot.telegram.callApi.mockImplementation((_m: string, p: any) => {
      // Третьему по порядку Telegram велит ждать час — рассылка встаёт.
      if (block && p.chat_id === 3) return Promise.reject(limited);
      sent.push(p.chat_id);
      return Promise.resolve();
    });
    await sendBroadcast(fakeBot, 'привет');
    await service.broadcast.current;
    const run = [...runs.rows.values()][0];
    expect(sent).toEqual([1, 2]);
    expect(run).toMatchObject({
      status: 'done',
      sent: 2,
      limited: 2,
      cursor: 2n,
    });

    block = false;
    const { text, data } = await resume(fakeBot);
    expect(text).toContain('привет');
    await runAction(fakeBot, data, admin);
    await service.broadcast.current;
    expect(sent).toEqual([1, 2, 3, 4]);
    expect(run).toMatchObject({
      status: 'done',
      sent: 4,
      limited: 0,
      cursor: 4n,
    });

    const again = await runAction(fakeBot, data, admin);
    await service.broadcast.current;
    expect(sent).toEqual([1, 2, 3, 4]);
    expect(again.reply.mock.calls[0][0]).toContain('уже отправлена');
    expect((await resume(fakeBot)).text).toBe('Недосланных рассылок нет.');
  }, 10_000);

  it('прерванный рестартом прогон досылается с курсора', async () => {
    const { service, fakeBot, runs } = setup();
    await runCommand(fakeBot, 'broadcast', {
      ...admin,
      message: { text: '/broadcast привет' },
    });
    const run = [...runs.rows.values()][0];
    // Как после рестарта: двоим ушло, курсор записан, крон пометил interrupted.
    Object.assign(run, { status: 'interrupted', sent: 2, cursor: 2n });
    await runAction(fakeBot, (await resume(fakeBot)).data, admin);
    await service.broadcast.current;
    expect(
      fakeBot.telegram.callApi.mock.calls.map((c: any[]) => c[1].chat_id),
    ).toEqual([3, 4]);
    expect(run).toMatchObject({ status: 'done', sent: 4, cursor: 4n });
  }, 10_000);

  it('не-админ: команда и кнопка отказывают, прогон не тронут', async () => {
    const { fakeBot, runs } = setup();
    await runCommand(fakeBot, 'broadcast', {
      ...admin,
      message: { text: '/broadcast привет' },
    });
    const run = [...runs.rows.values()][0];
    Object.assign(run, { status: 'interrupted', cursor: 2n });
    const c = await runCommand(fakeBot, 'broadcast_resume', {
      from: { id: 1 },
    });
    expect(c.reply).toHaveBeenCalledWith('⛔ Нет доступа');
    const ctx = await runAction(fakeBot, `bc_resume:${run.id}`, {
      from: { id: 1 },
    });
    expect(ctx.answerCbQuery).toHaveBeenCalledWith('⛔ Нет доступа', {
      show_alert: true,
    });
    expect(fakeBot.telegram.callApi).not.toHaveBeenCalled();
    expect(run.status).toBe('interrupted');
  });
});

// Реклама — только с отдельного согласия (ч.1 ст.18 38-ФЗ): /broadcast_ads
// берёт адресатов с adsConsentAt, помечает «Реклама» и даёт отказ /ads_off.
describe('TelegramAdminService — /broadcast_ads (рекламная)', () => {
  it('адресаты — только давшие согласие; текст с пометкой и отказом', async () => {
    process.env.ADMIN_ID = '999';
    const { service, fakeBot, accountService, runs } = makeDeps({
      accountService: {
        getBroadcastUserIds: jest.fn().mockResolvedValue([5n]),
      },
    });
    service.onModuleInit();
    const cmd = await runCommand(fakeBot, 'broadcast_ads', {
      from: { id: 999 },
      message: {
        text: '/broadcast_ads T0ken1 | ИП Котов, ИНН 7701234567 | консультации со скидкой',
      },
    });
    expect(accountService.getBroadcastUserIds).toHaveBeenCalledWith('ads');
    const [row] = [...runs.rows.values()];
    expect(row.kind).toBe('ads');
    expect(row).toMatchObject({
      erid: 'T0ken1',
      advertiser: 'ИП Котов, ИНН 7701234567',
    });
    expect(row.text).toMatch(
      /^Реклама\. ИП Котов, ИНН 7701234567\. erid: T0ken1\n\nконсультации со скидкой\n\n/,
    );
    expect(row.text).toContain('/ads_off');
    const kb = cmd.reply.mock.calls[0][1].reply_markup.inline_keyboard[0];
    accountService.getBroadcastUserIds.mockClear();
    await runAction(fakeBot, kb[0].callback_data, { from: { id: 999 } });
    await service.broadcast.current;
    // Отправка пересобирает адресатов тем же фильтром, а не служебным.
    expect(accountService.getBroadcastUserIds).toHaveBeenCalledWith('ads');
    expect(fakeBot.telegram.callApi).toHaveBeenCalledWith(
      'sendMessage',
      expect.objectContaining({ chat_id: 5, text: row.text }),
      expect.anything(),
    );
  }, 10_000);

  it('без ERID и рекламодателя рассылка не создаётся, админ видит формат', async () => {
    process.env.ADMIN_ID = '999';
    const { service, fakeBot, runs } = makeDeps();
    service.onModuleInit();
    const cmd = await runCommand(fakeBot, 'broadcast_ads', {
      from: { id: 999 },
      message: { text: '/broadcast_ads консультации со скидкой' },
    });
    expect(runs.rows.size).toBe(0);
    expect(cmd.reply.mock.calls[0][0]).toMatch(/Нет ERID[\s\S]*Формат/);
  });

  it('/broadcast — служебная: всем по BOT_WRITES_TO, текст как есть', async () => {
    process.env.ADMIN_ID = '999';
    const { service, fakeBot, accountService, runs } = makeDeps();
    service.onModuleInit();
    await runCommand(fakeBot, 'broadcast', {
      from: { id: 999 },
      message: { text: '/broadcast новая функция' },
    });
    expect(accountService.getBroadcastUserIds).toHaveBeenCalledWith('service');
    const [row] = [...runs.rows.values()];
    expect(row).toMatchObject({ kind: 'service', text: 'новая функция' });
  });
});
