import { localDate } from '../utils/tz';
import { botActivityMiddleware } from './bot-activity.middleware';

type Mw = (ctx: unknown, next: () => Promise<void>) => unknown;
const flush = () => new Promise((r) => setImmediate(r));
const today = () => localDate('Europe/Moscow');

function setup(date: () => string = today) {
  const record = jest.fn(async () => ({ tz: 'Europe/Moscow', date: date() }));
  const warn = jest.fn();
  const mw = botActivityMiddleware(record, { warn }) as unknown as Mw;
  const next = jest.fn(async () => undefined);
  return { record, warn, mw, next };
}

const msg = (id: number) => ({ from: { id }, message: { text: 'hi' } });

describe('botActivityMiddleware', () => {
  it('сообщение человека пишет заход один раз за день', async () => {
    const { record, mw, next } = setup();
    await mw(msg(7), next);
    await flush();
    await mw(msg(7), next);
    await mw({ from: { id: 7 }, callbackQuery: { data: 'x' } }, next);
    await flush();
    expect(record).toHaveBeenCalledTimes(1);
    expect(record).toHaveBeenCalledWith(7);
    expect(next).toHaveBeenCalledTimes(3);
  });

  it('новый день в поясе человека — снова пишет', async () => {
    const { record, mw, next } = setup(() => '2000-01-01');
    await mw(msg(7), next);
    await flush();
    await mw(msg(7), next);
    await flush();
    expect(record.mock.calls).toEqual([[7], [7]]);
  });

  it('не апдейт от человека (бот, смена статуса чата, без from) — не пишет', async () => {
    const { record, mw, next } = setup();
    await mw({ from: { id: 1, is_bot: true }, message: {} }, next);
    await mw({ from: { id: 2 }, myChatMember: {} }, next);
    await mw({ message: {} }, next);
    await flush();
    expect(record.mock.calls).toEqual([]);
    expect(next.mock.calls).toHaveLength(3);
  });

  it('ответ не ждёт записи, ошибка записи — в warn, а не наверх', async () => {
    const record = jest.fn(() => new Promise<never>(() => undefined));
    const mw = botActivityMiddleware(record, {
      warn: jest.fn(),
    }) as unknown as Mw;
    const next = jest.fn(async () => undefined);
    await mw(msg(3), next);
    expect(record).toHaveBeenCalledWith(3);
    expect(next.mock.calls).toHaveLength(1);

    const failing = jest.fn(async () => {
      throw new Error('db down');
    });
    const warn = jest.fn();
    const mw2 = botActivityMiddleware(failing, { warn }) as unknown as Mw;
    await mw2(msg(4), next);
    await flush();
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('db down'));
  });
});
