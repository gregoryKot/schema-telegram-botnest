// Атрибуция посева: /start с deep-link `src_<slug>` пишет signup_source
// РОВНО ОДИН РАЗ, при первом касании нового юзера, до гейта согласия (чтобы
// видеть и конверсию «переход → принял соглашение»). Продолжение
// telegram.service.onboarding.spec.ts — свой файл (лимит ~300 строк,
// CLAUDE.md), makeDeps по тому же образцу.
import { Logger } from '@nestjs/common';
import { TelegramService } from './telegram.service';
import { makeFakeBot, runCommand } from './telegram.test-helpers.spec';

function makeDeps(overrides: Record<string, any> = {}) {
  const botService = {
    // По умолчанию — новый юзер (getUserSettings → null, isReturning=false).
    getUserSettings: jest.fn().mockResolvedValue(null),
    hasAcceptedDisclaimer: jest.fn().mockResolvedValue(false),
    ...overrides.botService,
  };
  const analyticsService = {
    getConsecutiveDays: jest.fn().mockResolvedValue(0),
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
  const practicesService = { ...overrides.practicesService };
  const notificationService = { ...overrides.notificationService };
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
  return { service, fakeBot, analyticsEvents, pairsService };
}

beforeEach(() => {
  jest.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('TelegramService — /start src_<slug> (атрибуция посева)', () => {
  it('новый юзер, известный slug — пишет signup_source один раз с нормализованным src', async () => {
    const { fakeBot, service, analyticsEvents } = makeDeps();
    service.onModuleInit();
    await runCommand(fakeBot, 'start', {
      from: { id: 42 },
      payload: 'src_seed1',
    });
    expect(analyticsEvents.track).toHaveBeenCalledTimes(1);
    expect(analyticsEvents.track).toHaveBeenCalledWith(42n, 'signup_source', {
      src: 'seed1',
    });
  });

  it('новый юзер, неизвестный/мусорный slug — нормализуется в other (правило №7)', async () => {
    const { fakeBot, service, analyticsEvents } = makeDeps();
    service.onModuleInit();
    await runCommand(fakeBot, 'start', {
      from: { id: 42 },
      payload: 'src_черный_нал',
    });
    expect(analyticsEvents.track).toHaveBeenCalledWith(42n, 'signup_source', {
      src: 'other',
    });
  });

  it('возвращающийся юзер по той же ссылке — НЕ пишет событие повторно', async () => {
    const { fakeBot, service, analyticsEvents } = makeDeps({
      botService: {
        getUserSettings: jest.fn().mockResolvedValue({ addressForm: 'ty' }),
        hasAcceptedDisclaimer: jest.fn().mockResolvedValue(true),
      },
    });
    service.onModuleInit();
    const ctx = await runCommand(fakeBot, 'start', {
      from: { id: 42 },
      payload: 'src_seed1',
    });
    // Голого not.toHaveBeenCalled() недостаточно: он же прошёл бы, если бы
    // isReturning вообще не считался и track() не вызывался никогда — тест
    // должен убедиться, что ветка src_ реально дошла до проверки isReturning
    // (а не была пропущена целиком) и что обычный сценарий возврата не
    // сломан: юзер всё равно получает приветствие «с возвращением».
    expect(analyticsEvents.track).not.toHaveBeenCalled();
    expect(ctx.reply).toHaveBeenCalledWith(
      expect.stringContaining('С возвращением'),
      expect.anything(),
    );
  });

  it('пишется ДО гейта согласия — событие есть, даже если согласие ещё не принято', async () => {
    const { fakeBot, service, analyticsEvents } = makeDeps({
      botService: { hasAcceptedDisclaimer: jest.fn().mockResolvedValue(false) },
    });
    service.onModuleInit();
    const ctx = await runCommand(fakeBot, 'start', {
      from: { id: 42 },
      payload: 'src_channel',
    });
    expect(analyticsEvents.track).toHaveBeenCalledWith(42n, 'signup_source', {
      src: 'channel',
    });
    // ...и при этом всё равно показывает экран согласия — ветка src_ не
    // подменяет и не пропускает обычный онбординг.
    expect(ctx.reply).toHaveBeenCalledWith(
      expect.stringContaining('Соглашение'),
      expect.anything(),
    );
  });

  it('pair_-payload не трогается веткой src_ — событие не пишется, пара всё ещё работает', async () => {
    const { fakeBot, service, analyticsEvents, pairsService } = makeDeps({
      botService: { hasAcceptedDisclaimer: jest.fn().mockResolvedValue(true) },
    });
    service.onModuleInit();
    const ctx = await runCommand(fakeBot, 'start', {
      from: { id: 42 },
      payload: 'pair_abc123',
    });
    expect(analyticsEvents.track).not.toHaveBeenCalled();
    expect(pairsService.joinPair).toHaveBeenCalledWith(42n, 'ABC123');
    expect(ctx.reply).toHaveBeenCalledWith(
      expect.stringContaining('Вы в паре!'),
      expect.anything(),
    );
  });

  it('/start без payload — событие не пишется вовсе', async () => {
    const { fakeBot, service, analyticsEvents } = makeDeps();
    service.onModuleInit();
    const ctx = await runCommand(fakeBot, 'start', { from: { id: 42 } });
    expect(analyticsEvents.track).not.toHaveBeenCalled();
    // ...и обычный онбординг всё равно идёт — гейт согласия показывается,
    // отсутствие payload не глушит хендлер молча (не «упал раньше» из-за
    // необработанного undefined-пейлоада).
    expect(ctx.reply).toHaveBeenCalledWith(
      expect.stringContaining('Соглашение'),
      expect.anything(),
    );
  });
});

// Вход на сайт через Telegram убран (2026-11): прежняя ссылка `login_<КОД>`
// не подтверждает вход, а говорит, куда идти, и не глушит обычный /start.
describe('TelegramService — /start signin («Открыть бота» с экрана входа)', () => {
  const start = async (settings: unknown) => {
    const { fakeBot, service } = makeDeps({
      botService: { getUserSettings: jest.fn().mockResolvedValue(settings) },
    });
    service.onModuleInit();
    return runCommand(fakeBot, 'start', {
      from: { id: 42 },
      payload: 'signin',
    });
  };

  it('знакомому — одна кнопка на шаг «добавить вход», без приветствия', async () => {
    const ctx = await start({ addressForm: 'vy' });
    expect(ctx.reply).toHaveBeenCalledTimes(1);
    const [text, extra] = ctx.reply.mock.calls[0] as [string, unknown];
    expect(text).toContain('Добавьте здесь VK ID или Яндекс ID');
    expect(JSON.stringify(extra)).toContain('/install');
  });

  it('новому человеку — обычное приветствие', async () => {
    const ctx = await start(null);
    expect(ctx.reply).toHaveBeenCalledWith(
      expect.stringContaining('Соглашение'),
      expect.anything(),
    );
  });
});

describe('TelegramService — /start login_<КОД> (прежняя ссылка входа)', () => {
  it('отвечает, что вход закрыт, и показывает обычный онбординг', async () => {
    const { fakeBot, service } = makeDeps();
    service.onModuleInit();
    const ctx = await runCommand(fakeBot, 'start', {
      from: { id: 42 },
      payload: 'login_K7M2QX94',
    });
    expect(ctx.reply).toHaveBeenCalledWith(
      expect.stringContaining('Вход на сайт через Telegram закрыт'),
    );
    expect(ctx.reply).toHaveBeenCalledWith(
      expect.stringContaining('Соглашение'),
      expect.anything(),
    );
  });

  it('обычный /start про закрытый вход не говорит', async () => {
    const { fakeBot, service } = makeDeps();
    service.onModuleInit();
    const ctx = await runCommand(fakeBot, 'start', { from: { id: 42 } });
    expect(ctx.reply).not.toHaveBeenCalledWith(
      expect.stringContaining('Вход на сайт через Telegram закрыт'),
    );
  });
});
