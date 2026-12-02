// Продолжение telegram.service.onboarding.spec.ts (лимит ~300 строк на файл,
// CLAUDE.md — вынесено в отдельный файл): consent:accept — отдельная кнопка
// согласия на ПДн (и её легаси-имя accept_consent),
// accept:(ty|vy)/cancel/back:welcome — их непокрытые ветки catch/фолбэк
// (базовый happy-path уже покрыт telegram.service.spec.ts). treq — вынесен
// на TelegramAdminService (правило №10 CLAUDE.md), см.
// telegram.admin.service.treq.spec.ts.
import { Logger } from '@nestjs/common';
import { TelegramService, WELCOME_TEXT } from './telegram.service';
import {
  makeFakeBot,
  runCommand,
  runAction,
} from './telegram.test-helpers.spec';

function makeDeps(overrides: Record<string, any> = {}) {
  const botService = {
    getUserSettings: jest.fn().mockResolvedValue(null),
    updateUserSettings: jest.fn().mockResolvedValue(undefined),
    acceptDisclaimer: jest.fn().mockResolvedValue(undefined),
    hasAcceptedDisclaimer: jest.fn().mockResolvedValue(false),
    ...overrides.botService,
  };
  const analyticsService = {
    ...overrides.analyticsService,
  };
  const accountService = {
    registerUser: jest.fn().mockResolvedValue(undefined),
    // Канонический номер: по умолчанию совпадает с telegramId (пользователь
    // бота без отдельного веб-входа). Спеки про слияние переопределяют.
    canonicalUserId: jest.fn(async (id: number) => BigInt(id)),
    ...overrides.accountService,
  };
  const pairsService = {
    joinPair: jest.fn().mockResolvedValue(true),
    ...overrides.pairsService,
  };
  const practicesService = {
    checkinPlan: jest.fn().mockResolvedValue(undefined),
    ...overrides.practicesService,
  };
  const notificationService = {
    cancel: jest.fn().mockResolvedValue(undefined),
    schedule: jest.fn().mockResolvedValue(undefined),
    ...overrides.notificationService,
  };
  const analyticsEvents = {
    track: jest.fn().mockResolvedValue(undefined),
    ...overrides.analyticsEvents,
  };
  const fakeBot = makeFakeBot();
  const service = new TelegramService(
    fakeBot.bot,
    botService,
    analyticsService,
    accountService,
    pairsService,
    practicesService,
    notificationService,
    analyticsEvents,
  );
  return {
    service,
    fakeBot,
    botService,
    accountService,
    pairsService,
    analyticsEvents,
  };
}

beforeEach(() => {
  jest.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('TelegramService — consent:accept (согласие на ПДн отдельно)', () => {
  it.each(['consent:accept', 'accept_consent'])(
    '%s — сохраняет согласие, следующим шагом 18+ и форма (accept:ty|vy)',
    async (data) => {
      const { service, fakeBot, botService } = makeDeps();
      service.onModuleInit();
      const ctx = await runAction(fakeBot, data, { from: { id: 1 } });
      expect(botService.acceptDisclaimer).toHaveBeenCalledWith(1n);
      expect(botService.updateUserSettings).not.toHaveBeenCalled();
      const [text, kb] = ctx.editMessageText.mock.calls[0];
      expect(text).toContain('как удобнее общаться');
      expect(text).toContain('есть 18');
      const buttons = kb.reply_markup.inline_keyboard.flat();
      expect(buttons.map((b: any) => b.callback_data)).toEqual([
        'accept:ty',
        'accept:vy',
      ]);
    },
  );

  it('editMessageText падает (устаревшее сообщение) — фолбэк на reply', async () => {
    const { service, fakeBot } = makeDeps();
    service.onModuleInit();
    const ctx = await runAction(fakeBot, 'consent:accept', {
      from: { id: 1 },
      editMessageText: jest
        .fn()
        .mockRejectedValue(new Error('message too old')),
    });
    expect(ctx.reply).toHaveBeenCalledWith(
      expect.stringContaining('как удобнее общаться'),
      expect.anything(),
    );
  });

  it('с ожидающей pair-заявкой — в пару не вступает до 18+ и формы', async () => {
    const { service, fakeBot, pairsService } = makeDeps();
    service.onModuleInit();
    await runCommand(fakeBot, 'start', {
      from: { id: 1 },
      payload: 'pair_abc',
    });
    const ctx = await runAction(fakeBot, 'consent:accept', { from: { id: 1 } });
    expect(pairsService.joinPair).not.toHaveBeenCalled();
    expect(ctx.editMessageText).toHaveBeenCalledWith(
      expect.stringContaining('есть 18'),
      expect.anything(),
    );
  });

  it('ошибка внутри — логируется, не бросает, отвечает попыткой фолбэк-сообщения', async () => {
    jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    const { service, fakeBot } = makeDeps({
      botService: {
        acceptDisclaimer: jest.fn().mockRejectedValue(new Error('db down')),
      },
    });
    service.onModuleInit();
    const ctx = await runAction(fakeBot, 'consent:accept', { from: { id: 1 } });
    // acceptDisclaimer упал до editMessageText/reply — хендлер идёт в catch
    // и шлёт извинение НОВЫМ сообщением: правка стёрла бы кнопку согласия,
    // и «нажать ещё раз» было бы нечего. Ловим реальный вызов, а не «не бросило».
    expect(ctx.reply).toHaveBeenCalledWith(
      expect.stringContaining('Попробуй нажать ещё раз'),
    );
    expect(ctx.editMessageText).not.toHaveBeenCalled();
  });

  // Аудит 2026-10 (по образцу паузы #978): тост «Принято ✅» уходил до записи.
  it('тост пустой и уходит до записи согласия, выбор обращения — после', async () => {
    const { service, fakeBot, botService } = makeDeps();
    service.onModuleInit();
    const ctx = await runAction(fakeBot, 'consent:accept', { from: { id: 1 } });
    expect(ctx.answerCbQuery).toHaveBeenCalledWith();
    const [answered] = ctx.answerCbQuery.mock.invocationCallOrder;
    const [saved] = botService.acceptDisclaimer.mock.invocationCallOrder;
    const [edited] = ctx.editMessageText.mock.invocationCallOrder;
    expect(answered).toBeLessThan(saved);
    expect(saved).toBeLessThan(edited);
  });
});

const consented = () => ({
  botService: { hasAcceptedDisclaimer: jest.fn().mockResolvedValue(true) },
});

describe('TelegramService — accept:(ty|vy) катастрофические ветки', () => {
  it('без согласия на ПДн (легаси-кнопка «Принять — на ты») — снова экран согласия, форма не пишется', async () => {
    const { service, fakeBot, botService } = makeDeps();
    service.onModuleInit();
    const ctx = await runAction(fakeBot, 'accept:ty', { from: { id: 1 } });
    expect(botService.acceptDisclaimer).not.toHaveBeenCalled();
    expect(botService.updateUserSettings).not.toHaveBeenCalled();
    const [text, kb] = ctx.editMessageText.mock.calls[0];
    expect(text).toContain('Соглашение');
    expect(kb.reply_markup.inline_keyboard.flat()[0].callback_data).toBe(
      'consent:accept',
    );
  });

  it('editMessageText падает — фолбэк на reply с тем же текстом', async () => {
    const { service, fakeBot } = makeDeps(consented());
    service.onModuleInit();
    const ctx = await runAction(fakeBot, 'accept:ty', {
      from: { id: 1 },
      editMessageText: jest.fn().mockRejectedValue(new Error('too old')),
    });
    expect(ctx.reply).toHaveBeenCalledWith(
      expect.stringContaining(WELCOME_TEXT),
      expect.anything(),
    );
  });

  it('ошибка записи формы — тост без текста, извинение новым сообщением, кнопки на месте', async () => {
    jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    const { service, fakeBot } = makeDeps({
      botService: {
        hasAcceptedDisclaimer: jest.fn().mockResolvedValue(true),
        updateUserSettings: jest.fn().mockRejectedValue(new Error('db down')),
      },
    });
    service.onModuleInit();
    const ctx = await runAction(fakeBot, 'accept:vy', { from: { id: 1 } });
    expect(ctx.answerCbQuery).toHaveBeenCalledWith();
    expect(ctx.reply).toHaveBeenCalledWith(
      'Что-то пошло не так. Попробуйте нажать ещё раз.',
    );
    expect(ctx.editMessageText).not.toHaveBeenCalled();
  });

  it('тост пустой и уходит до БД, приветствие — после записи формы', async () => {
    const { service, fakeBot, botService } = makeDeps(consented());
    service.onModuleInit();
    const ctx = await runAction(fakeBot, 'accept:ty', { from: { id: 1 } });
    expect(ctx.answerCbQuery).toHaveBeenCalledWith();
    const [answered] = ctx.answerCbQuery.mock.invocationCallOrder;
    const [read] = botService.hasAcceptedDisclaimer.mock.invocationCallOrder;
    const [form] = botService.updateUserSettings.mock.invocationCallOrder;
    const [edited] = ctx.editMessageText.mock.invocationCallOrder;
    expect(answered).toBeLessThan(read);
    expect(form).toBeLessThan(edited);
  });
});

describe('TelegramService — cancel/back:welcome ошибки', () => {
  it('cancel: deleteMessage падает — ошибка залогирована, answerCbQuery всё равно отдан до сбоя', async () => {
    jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    const { service, fakeBot } = makeDeps();
    service.onModuleInit();
    const ctx = await runAction(fakeBot, 'cancel', {
      deleteMessage: jest.fn().mockRejectedValue(new Error('already deleted')),
    });
    // answerCbQuery() до обращения к Telegram API — инвариант CLAUDE.md
    // «отвечать до сайд-эффекта», проверяем, что он реально успел уйти.
    expect(ctx.answerCbQuery).toHaveBeenCalledWith();
  });

  it('back:welcome: editMessageText падает — фолбэк reply с приветствием', async () => {
    const { service, fakeBot } = makeDeps();
    service.onModuleInit();
    const ctx = await runAction(fakeBot, 'back:welcome', {
      editMessageText: jest.fn().mockRejectedValue(new Error('too old')),
    });
    expect(ctx.reply).toHaveBeenCalledWith(
      expect.stringContaining('Привет!'),
      expect.anything(),
    );
  });

  it('back:welcome: и editMessageText, и reply падают — ошибка залогирована, оба фолбэка реально вызваны', async () => {
    jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    const { service, fakeBot } = makeDeps();
    service.onModuleInit();
    const editMessageText = jest.fn().mockRejectedValue(new Error('too old'));
    const reply = jest.fn().mockRejectedValue(new Error('chat gone'));
    await runAction(fakeBot, 'back:welcome', {
      editMessageText,
      reply,
    });
    expect(editMessageText).toHaveBeenCalledWith(
      WELCOME_TEXT,
      expect.anything(),
    );
    expect(reply).toHaveBeenCalledWith(WELCOME_TEXT, expect.anything());
  });
});

// Разбор 2026-08-29. Слияние аккаунтов физически удаляет строку User
// источника, а привязка Telegram переезжает на цель. /start после этого шёл
// по сырому ctx.from.id и upsert'ом заводил рядом ВТОРОЙ, пустой аккаунт —
// раздвоение, которое человек только что вручную вылечил, возвращалось само.
describe('/start у слитого аккаунта', () => {
  const TG = 42;
  const WEB = 1_000_000_000_000_777n;

  function mergedDeps() {
    return makeDeps({
      accountService: {
        canonicalUserId: jest.fn(async () => WEB),
      },
      botService: {
        hasAcceptedDisclaimer: jest.fn().mockResolvedValue(true),
        getUserSettings: jest.fn().mockResolvedValue({ addressForm: 'vy' }),
      },
    });
  }

  it('регистрирует ЦЕЛЕВОЙ аккаунт, а не заводит новый по telegramId', async () => {
    const { service, fakeBot, accountService } = mergedDeps();
    service.onModuleInit();

    await runCommand(fakeBot, 'start', { from: { id: TG, first_name: 'Ася' } });

    expect(accountService.registerUser).toHaveBeenCalledWith(WEB, 'Ася');
    expect(accountService.registerUser).not.toHaveBeenCalledWith(
      BigInt(TG),
      expect.anything(),
    );
  });

  it('настройки читаются по целевому номеру — иначе новичковый онбординг покажется повторно', async () => {
    const { service, fakeBot, botService } = mergedDeps();
    service.onModuleInit();

    await runCommand(fakeBot, 'start', { from: { id: TG } });

    expect(botService.getUserSettings).toHaveBeenCalledWith(WEB);
  });

  it('человек без слияния по-прежнему живёт под своим telegramId', async () => {
    // Контрольный случай: сужение пути не должно сломать «обычного»
    // пользователя бота, которому привязку никогда не заводили.
    const { service, fakeBot, accountService } = makeDeps({
      botService: {
        hasAcceptedDisclaimer: jest.fn().mockResolvedValue(true),
        getUserSettings: jest.fn().mockResolvedValue({ addressForm: 'ty' }),
      },
    });
    service.onModuleInit();

    await runCommand(fakeBot, 'start', { from: { id: TG, first_name: 'Ася' } });

    expect(accountService.registerUser).toHaveBeenCalledWith(BigInt(TG), 'Ася');
  });
});
