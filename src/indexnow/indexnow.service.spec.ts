import { FLUSH_DELAY_MS, IndexNowService } from './indexnow.service';
import { indexNowLast } from './indexnow.client';

const KEY = 'a1b2c3d4e5f6a7b8';

function make(claim = true) {
  const cronLeader = { claimRun: jest.fn(async () => claim) };
  const svc = new IndexNowService(cronLeader as any);
  const submit = jest.fn(async (urls: readonly string[]) =>
    urls.length
      ? [
          {
            endpoint: 'https://yandex.com/indexnow',
            host: 'schemehappens.ru',
            urls: urls.length,
            status: 200,
          },
        ]
      : [],
  );
  svc.submit = submit;
  return { svc, submit, cronLeader };
}

describe('IndexNowService', () => {
  const saved = process.env.INDEXNOW_KEY;
  beforeEach(() => {
    jest.useFakeTimers();
    process.env.INDEXNOW_KEY = KEY;
  });
  afterEach(() => {
    jest.useRealTimers();
    process.env.INDEXNOW_KEY = saved;
  });

  it('серия правок за минуту уходит одним пингом с объединёнными адресами', async () => {
    const { svc, submit } = make();
    svc.notify(['https://schemehappens.ru/a']);
    svc.notify(['https://schemehappens.ru/a', 'https://schemehappens.ru/b']);
    expect(submit.mock.calls).toEqual([]);
    await jest.advanceTimersByTimeAsync(FLUSH_DELAY_MS);
    expect(submit).toHaveBeenCalledTimes(1);
    expect(submit).toHaveBeenCalledWith(
      ['https://schemehappens.ru/a', 'https://schemehappens.ru/b'],
      KEY,
    );
    expect(indexNowLast.at).not.toBeNull();
    svc.onModuleDestroy();
  });

  it('без ключа очередь не копится и сеть не трогается', async () => {
    delete process.env.INDEXNOW_KEY;
    const { svc, submit } = make();
    svc.notify(['https://schemehappens.ru/a']);
    await jest.advanceTimersByTimeAsync(FLUSH_DELAY_MS * 2);
    expect(submit.mock.calls).toEqual([]);
  });

  it('деплой: главные обоих сайтов под арендой', async () => {
    const { svc, submit, cronLeader } = make();
    await svc.pingDeploy();
    await svc.flush();
    expect(cronLeader.claimRun).toHaveBeenCalledWith(
      'indexNowDeploy',
      expect.any(Number),
    );
    expect(submit).toHaveBeenCalledWith(
      ['https://schemehappens.ru/', 'https://kotlarewski.gr/'],
      KEY,
    );
  });

  it('аренду взял другой инстанс — деплой-пинга нет', async () => {
    const { svc, submit } = make(false);
    await svc.pingDeploy();
    expect(await svc.flush()).toEqual([]);
    expect(submit.mock.calls).toEqual([]);
  });

  it('старт приложения взводит пинг деплоя, закрытие снимает таймер', async () => {
    const { svc, cronLeader } = make();
    svc.onApplicationBootstrap();
    svc.onModuleDestroy();
    await jest.advanceTimersByTimeAsync(120_000);
    expect(cronLeader.claimRun.mock.calls).toEqual([]);
  });
});
