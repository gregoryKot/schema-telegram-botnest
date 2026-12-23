import { registerShutdown } from './graceful-shutdown';

function setup(close: () => Promise<unknown>) {
  const handlers: Record<string, () => void> = {};
  const exit = jest.fn();
  const proc = {
    on: (s: string, h: () => void) => void (handlers[s] = h),
    exit,
  };
  const app = { close: jest.fn(close) };
  registerShutdown(app, proc as never, 1000);
  return { handlers, exit, app };
}

describe('registerShutdown', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('зависший close() обрывается по таймеру кодом 1', () => {
    const t = setup(() => new Promise(() => {}));
    t.handlers.SIGTERM();
    jest.advanceTimersByTime(999);
    expect(t.exit).not.toHaveBeenCalled();
    jest.advanceTimersByTime(1);
    expect(t.exit).toHaveBeenCalledWith(1);
  });

  it('повторный сигнал не закрывает приложение второй раз', () => {
    const t = setup(() => Promise.resolve());
    t.handlers.SIGTERM();
    t.handlers.SIGINT();
    expect(t.app.close.mock.calls).toHaveLength(1);
    expect(t.exit).not.toHaveBeenCalled();
  });

  it('упавший close() — выход кодом 1 сразу', async () => {
    const t = setup(() => Promise.reject(new Error('boom')));
    t.handlers.SIGINT();
    await jest.advanceTimersByTimeAsync(0);
    expect(t.exit).toHaveBeenCalledWith(1);
  });
});
