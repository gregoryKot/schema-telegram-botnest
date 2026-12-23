// Канал MAX в очереди (...queue.max.ts): третий после push и Telegram, одно
// сообщение на человека. Только MAX-вход → любой тип уходит в MAX;
// есть Telegram или подписка — MAX не зовётся.
import { Logger } from '@nestjs/common';
import { runProcessQueue, type QueueDeps } from './telegram.schedule-queue';
import { RejectCounter, MAX_REJECTS } from './telegram.schedule-queue.rejects';
import type { SendSettings } from '../bot/send-settings';
import type { PushOutcome } from '../push/push.service';

const NOON = new Date('2026-07-16T12:00:00+03:00');
const row = (id: number, type = 'weekly_repeat') => ({
  id,
  userId: 5n,
  type,
  payload: { kind: 'mode', key: 'vulnerable_child', count: 3 },
  sendAt: NOON,
});
const settings = (over: Partial<SendSettings> = {}): SendSettings => ({
  tz: 'Europe/Moscow',
  start: 22,
  end: 8,
  form: 'ty',
  chatId: null,
  maxUserId: '9001',
  hasPush: false,
  pausedUntil: null,
  remindersOn: true,
  ...over,
});

function deps(
  s: SendSettings,
  opts: { push?: PushOutcome; max?: jest.Mock } = {},
) {
  const notificationService = {
    getDue: jest.fn().mockResolvedValue([row(1)]),
    claim: jest.fn().mockResolvedValue(true),
    releaseClaim: jest.fn().mockResolvedValue(undefined),
    markSent: jest.fn().mockResolvedValue(undefined),
    cancelOne: jest.fn().mockResolvedValue(undefined),
    defer: jest.fn().mockResolvedValue(undefined),
    countProactiveInDay: jest.fn().mockResolvedValue(0),
    isTherapistTaskLive: jest.fn().mockResolvedValue(true),
  };
  const bot = {
    telegram: { callApi: jest.fn().mockResolvedValue({ message_id: 1 }) },
  };
  const max = opts.max ?? jest.fn().mockResolvedValue(undefined);
  const d = {
    bot,
    accountService: {
      getSendSettingsFor: jest.fn().mockResolvedValue(new Map([['5', s]])),
      markUserBlocked: jest.fn(),
    },
    notificationService,
    logger: new Logger('queue-max-spec'),
    pace: { pauseMs: 0 },
    rejects: new RejectCounter(),
    push: { sendToUser: jest.fn().mockResolvedValue(opts.push ?? 'sent') },
    max,
  } as unknown as QueueDeps;
  return { d, bot, max, notificationService };
}

beforeEach(() => {
  jest.useFakeTimers({
    doNotFake: ['setTimeout', 'clearTimeout', 'setImmediate'],
  });
  jest.setSystemTime(NOON);
  jest.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
  jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
});
afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe('очередь: канал MAX', () => {
  it('только MAX — «Повторы недели» поставлены в очередь и ушли в MAX без названий', async () => {
    const t = deps(settings());
    await runProcessQueue(t.d);
    expect(t.max).toHaveBeenCalledWith(
      '9001',
      expect.stringContaining('«Карте себя»'),
    );
    expect(t.max.mock.calls[0][1]).not.toContain('Уязвимый');
    expect(t.notificationService.markSent).toHaveBeenCalledWith(1);
    expect(t.bot.telegram.callApi).not.toHaveBeenCalled();
  });

  it('есть Telegram — ушло в Telegram, в MAX не ушло', async () => {
    const t = deps(settings({ chatId: 777n }));
    await runProcessQueue(t.d);
    expect(t.bot.telegram.callApi).toHaveBeenCalledWith(
      'sendMessage',
      expect.objectContaining({ chat_id: 777 }),
      expect.anything(),
    );
    expect(t.max).not.toHaveBeenCalled();
  });

  it('есть подписка — ушло пушем, в MAX не ушло', async () => {
    const t = deps(settings({ hasPush: true }));
    await runProcessQueue(t.d);
    expect(t.d.push!.sendToUser).toHaveBeenCalledWith(5n, expect.any(Object));
    expect(t.max).not.toHaveBeenCalled();
  });

  it('подписок не осталось, Telegram нет — в этом же проходе MAX', async () => {
    const t = deps(settings({ hasPush: true }), { push: 'gone' });
    await runProcessQueue(t.d);
    expect(t.max).toHaveBeenCalledWith('9001', expect.any(String));
    expect(t.notificationService.markSent).toHaveBeenCalledWith(1);
  });

  it('задание терапевта — в MAX текстом со ссылкой на задание, без «некому доставить»', async () => {
    const t = deps(settings());
    t.notificationService.getDue.mockResolvedValue([
      { ...row(1, 'task_assigned'), payload: { taskId: 42, title: 'Дневник' } },
    ]);
    await runProcessQueue(t.d);
    expect(t.max.mock.calls[0][1]).toContain('/today?startapp=tasks_42');
    expect(t.notificationService.markSent).toHaveBeenCalledWith(1);
    expect(t.notificationService.cancelOne).not.toHaveBeenCalled();
  });

  it('напоминание — ссылка на сайт есть, кнопок-действий бота нет', async () => {
    const t = deps(settings());
    t.notificationService.getDue.mockResolvedValue([row(1, 'reminder')]);
    await runProcessQueue(t.d);
    const text: string = t.max.mock.calls[0][1];
    expect(text).toMatch(/: https:\/\/\S+\/today/);
    expect(text).not.toContain('Через час');
  });

  it('без токена MAX — «некому доставить»', async () => {
    const t = deps(settings());
    (t.d as { max?: unknown }).max = undefined;
    await runProcessQueue(t.d);
    expect(t.notificationService.cancelOne).toHaveBeenCalledWith(1);
    expect(t.notificationService.markSent).not.toHaveBeenCalled();
  });

  it('MAX не принял — повтор на следующем тике, после MAX_REJECTS снято; бот не блокируется', async () => {
    const max = jest.fn().mockRejectedValue(new Error('HTTP 503'));
    const t = deps(settings(), { max });
    for (let i = 1; i < MAX_REJECTS; i++) {
      await runProcessQueue(t.d);
      expect(t.notificationService.releaseClaim).toHaveBeenCalledTimes(i);
      expect(t.notificationService.cancelOne).not.toHaveBeenCalled();
    }
    await runProcessQueue(t.d);
    expect(t.notificationService.cancelOne).toHaveBeenCalledWith(1);
    expect(t.notificationService.markSent).not.toHaveBeenCalled();
    expect(t.d.accountService.markUserBlocked).not.toHaveBeenCalled();
  });

  it('MAX не ответил вовремя — строка отправлена, повтора нет', async () => {
    const max = jest
      .fn()
      .mockRejectedValue(new DOMException('timeout', 'TimeoutError'));
    const t = deps(settings(), { max });
    await runProcessQueue(t.d);
    expect(t.notificationService.markSent).toHaveBeenCalledWith(1);
    expect(t.notificationService.releaseClaim).not.toHaveBeenCalled();
    expect(t.notificationService.cancelOne).not.toHaveBeenCalled();
  });
});
