import { judgeZoomList, zoomProbe } from './probe-zoom';

const env = {
  ZOOM_ACCOUNT_ID: 'a',
  ZOOM_CLIENT_ID: 'b',
  ZOOM_CLIENT_SECRET: 'c',
};
const tok = async () => ({ token: 't', status: 200, body: '' });

describe('zoomProbe', () => {
  it('нет env — «не настроено», сеть не трогает', async () => {
    const token = jest.fn();
    const r = await zoomProbe({}, { token, list: jest.fn() }).run();
    expect(r).toEqual({ ok: true, detail: 'не настроено' });
    expect(token).not.toHaveBeenCalled();
  });

  it('список читается — зелёная', async () => {
    const r = await zoomProbe(env, {
      token: tok,
      list: async () => ({ result: 'ok', meetings: [] }),
    }).run();
    expect(r.ok).toBe(true);
  });

  it('код 4711 — «нет прав» со scopes', async () => {
    const r = await zoomProbe(env, {
      token: tok,
      list: async () => ({
        result: 'failed',
        meetings: [],
        detail: 'HTTP 400, код 4711: у приложения Zoom нет прав (scopes) x',
      }),
    }).run();
    expect(r.ok).toBe(false);
    expect(r.detail).toContain('meeting:read:list_meetings:admin');
  });

  it('403 — «нет прав»', () => {
    const r = judgeZoomList({
      result: 'forbidden',
      meetings: [],
      detail: 'HTTP 403',
    });
    expect(r.ok).toBe(false);
    expect(r.detail).toContain('нет прав');
  });

  it('прочий сбой — красная без подсказки про scopes', () => {
    const r = judgeZoomList({
      result: 'failed',
      meetings: [],
      detail: 'HTTP 500',
    });
    expect(r.ok).toBe(false);
    expect(r.detail).not.toContain('scopes');
  });

  it('токен не выдан — красная, не бросает', async () => {
    const r = await zoomProbe(env, {
      token: async () => ({ token: null, status: 401, body: '' }),
      list: jest.fn(),
    }).run();
    expect(r.ok).toBe(false);
    expect(r.detail).toContain('401');
  });

  it('исключение списка — красная, не бросает', async () => {
    const r = await zoomProbe(env, {
      token: tok,
      list: async () => {
        throw new Error('boom');
      },
    }).run();
    expect(r.ok).toBe(false);
  });
});
