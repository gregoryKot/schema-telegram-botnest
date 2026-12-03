import { requestZoomToken } from './zoom-token';

const creds = { accountId: 'a', clientId: 'b', clientSecret: 'c' };
const mockFetch = (impl: () => Promise<unknown>) =>
  jest.spyOn(global, 'fetch').mockImplementation(impl as never);
const res = (status: number, body: string) => new Response(body, { status });

afterEach(() => jest.restoreAllMocks());

describe('requestZoomToken', () => {
  it('200 с токеном', async () => {
    mockFetch(async () => res(200, '{"access_token":"t"}'));
    expect((await requestZoomToken(creds)).token).toBe('t');
  });
  it('не-ok — статус и тело', async () => {
    mockFetch(async () => res(401, 'bad'));
    expect(await requestZoomToken(creds)).toEqual({
      token: null,
      status: 401,
      body: 'bad',
    });
  });
  it('200 без access_token — null', async () => {
    mockFetch(async () => res(200, '{}'));
    expect((await requestZoomToken(creds)).token).toBeNull();
  });
  it('сеть упала — null, не бросает', async () => {
    mockFetch(async () => {
      throw new Error('down');
    });
    const r = await requestZoomToken(creds);
    expect(r).toMatchObject({ token: null, status: null });
  });
});
