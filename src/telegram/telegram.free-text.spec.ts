// Свободный текст боту (правило №7): кризисная фраза → карточка с обоими
// номерами, обычный текст → указатель с троттлингом, команды не трогаем.
import { Logger } from '@nestjs/common';
import { TelegramService } from './telegram.service';
import { makeFakeBot, makeCtx } from './telegram.test-helpers.spec';

const CRISIS = 'не хочу жить';

function setup() {
  const fakeBot = makeFakeBot();
  const track = jest.fn().mockResolvedValue(undefined);
  const botService = {
    getUserSettings: jest.fn().mockResolvedValue({ addressForm: 'ty' }),
  };
  const accountService = {
    canonicalUserId: jest.fn(async (id: number) => BigInt(id)),
  };
  const service = new TelegramService(
    fakeBot.bot,
    botService as never,
    {} as never,
    accountService as never,
    {} as never,
    {} as never,
    {} as never,
    { track } as never,
    {} as never,
  );
  service.onModuleInit();
  const call = fakeBot.bot.on.mock.calls.find(
    (c: unknown[]) => c[0] === 'text',
  );
  const handler = call?.[1] as (ctx: unknown, next: () => unknown) => unknown;
  const send = async (
    text: string,
    from = 1,
    reply: jest.Mock = jest.fn().mockResolvedValue(undefined),
  ) => {
    const ctx = makeCtx({ from: { id: from }, message: { text }, reply });
    const next = jest.fn();
    await handler(ctx, next);
    return { ctx, next };
  };
  return { send, track, fakeBot, botService };
}

afterEach(() => {
  delete process.env.BOT_REDIRECT_USERNAME;
  jest.restoreAllMocks();
});

describe('TelegramService — свободный текст', () => {
  beforeEach(() => {
    jest.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
  });

  it('кризисная фраза: карточка с обоими номерами и событие surface=bot без текста', async () => {
    const { send, track } = setup();
    const { ctx } = await send(CRISIS);
    const text = ctx.reply.mock.calls[0][0] as string;
    expect(text).toContain('8-800-100-49-94');
    expect(text).toContain('8-800-2000-122');
    expect(track).toHaveBeenCalledWith(1n, 'crisis_card_shown', {
      surface: 'bot',
    });
  });

  it('форма обращения не нашлась (сбой БД) — карточка всё равно уходит, на «ты»', async () => {
    const { send, botService } = setup();
    botService.getUserSettings.mockRejectedValue(new Error('db down'));
    const { ctx } = await send(CRISIS);
    expect(ctx.reply.mock.calls[0][0]).toContain('8-800-100-49-94');
  });

  it('кризисная карточка — на каждую фразу, без троттлинга', async () => {
    const { send } = setup();
    const a = await send(CRISIS);
    const b = await send(CRISIS);
    expect(a.ctx.reply.mock.calls[0][0]).toContain('8-800-100-49-94');
    expect(b.ctx.reply.mock.calls[0][0]).toContain('8-800-100-49-94');
  });

  it('обычный текст: указатель с кнопкой приложения, без события; повторный — молчание', async () => {
    const { send, track } = setup();
    const first = await send('привет, как дела');
    expect(first.ctx.reply.mock.calls[0][0]).toMatch(/в приложении/);
    expect(first.ctx.reply.mock.calls[0][1]).toBeDefined();
    expect(track).not.toHaveBeenCalled();
    const second = await send('ещё одно сообщение');
    expect(second.ctx.reply.mock.calls).toEqual([]);
    // другой человек получает свой указатель
    const other = await send('привет', 2);
    expect(other.ctx.reply.mock.calls[0][0]).toMatch(/в приложении/);
  });

  it('команда и не-текст уходят дальше, без ответа', async () => {
    const { send } = setup();
    const cmd = await send('/unknown');
    expect(cmd.next.mock.calls).toHaveLength(1);
    expect(cmd.ctx.reply.mock.calls).toEqual([]);
  });

  it('сбой ответа: в лог идёт ошибка, текст сообщения — нет, исключение не летит', async () => {
    const { send } = setup();
    const error = jest
      .spyOn(Logger.prototype, 'error')
      .mockImplementation(() => undefined);
    await send(CRISIS, 1, jest.fn().mockRejectedValue(new Error('network')));
    expect(error.mock.calls[0][0]).toBe('free text handler failed');
    expect(JSON.stringify(error.mock.calls)).not.toContain(CRISIS);
  });

  it('режим редиректа: обработчик text не ставится, остаётся message', () => {
    process.env.BOT_REDIRECT_USERNAME = 'new_bot';
    const { fakeBot } = setup();
    const names = fakeBot.bot.on.mock.calls.map((c: unknown[]) => c[0]);
    expect(names).toEqual(['message', 'callback_query']);
  });
});
