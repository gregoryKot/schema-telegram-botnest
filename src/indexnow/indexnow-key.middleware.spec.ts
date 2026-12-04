import { indexNowKeyMiddleware } from './indexnow-key.middleware';
import { indexNowKey } from './indexnow.config';
import { practiceDomainMiddleware } from '../practice-domain.middleware';

const KEY = 'a1b2c3d4e5f6a7b8';

function call(path: string) {
  const res = {
    setHeader: jest.fn(),
    type: jest.fn().mockReturnThis(),
    send: jest.fn(),
  };
  const next = jest.fn();
  indexNowKeyMiddleware({ path } as any, res as any, next);
  return { res, next };
}

describe('indexNowKey', () => {
  it('принимает ключ формата протокола, иначе выключен', () => {
    expect(indexNowKey({ INDEXNOW_KEY: ` ${KEY} ` })).toBe(KEY);
    expect(indexNowKey({ INDEXNOW_KEY: 'short' })).toBeNull();
    expect(indexNowKey({ INDEXNOW_KEY: 'with space inside!' })).toBeNull();
    expect(indexNowKey({})).toBeNull();
  });
});

describe('indexNowKeyMiddleware', () => {
  const saved = process.env.INDEXNOW_KEY;
  afterEach(() => {
    process.env.INDEXNOW_KEY = saved;
  });

  it('отдаёт ключ текстом по /<ключ>.txt', () => {
    process.env.INDEXNOW_KEY = KEY;
    const { res, next } = call(`/${KEY}.txt`);
    expect(res.type).toHaveBeenCalledWith('text/plain');
    expect(res.send).toHaveBeenCalledWith(KEY);
    expect(next.mock.calls).toEqual([]);
  });

  it('чужой путь и сайт без ключа — дальше по цепочке', () => {
    process.env.INDEXNOW_KEY = KEY;
    const other = call('/other.txt');
    expect(other.next).toHaveBeenCalledWith();
    expect(other.res.send.mock.calls).toEqual([]);
    delete process.env.INDEXNOW_KEY;
    const off = call(`/${KEY}.txt`);
    expect(off.next).toHaveBeenCalledWith();
    expect(off.res.send.mock.calls).toEqual([]);
  });
});

// Шов (№14/№19): на визитке файл ключа сперва проходит practiceDomainMiddleware.
describe('файл ключа на kotlarewski.gr', () => {
  it('practiceDomainMiddleware пропускает /<ключ>.txt, ключ отдаётся', () => {
    const saved = process.env.INDEXNOW_KEY;
    process.env.INDEXNOW_KEY = KEY;
    const req = {
      path: `/${KEY}.txt`,
      originalUrl: `/${KEY}.txt`,
      headers: { host: 'kotlarewski.gr' },
    };
    const res = {
      redirect: jest.fn(),
      setHeader: jest.fn(),
      type: jest.fn().mockReturnThis(),
      send: jest.fn(),
    };
    practiceDomainMiddleware(req as any, res as any, () =>
      indexNowKeyMiddleware(req as any, res as any, () => undefined),
    );
    expect(res.redirect.mock.calls).toEqual([]);
    expect(res.send).toHaveBeenCalledWith(KEY);
    process.env.INDEXNOW_KEY = saved;
  });
});
