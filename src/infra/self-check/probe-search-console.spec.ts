import { generateKeyPairSync } from 'node:crypto';
import { loadRecordedFixture } from '../../test-support/recorded-fixture';
import { fakeFetch } from '../../test-support/fake-fetch.spec-helper';
import {
  bingWebmasterProbe,
  googleSearchConsoleProbe,
  yandexWebmasterProbe,
} from './probe-search-console';

const fx = (n: string) => JSON.parse(loadRecordedFixture(`${n}.json`));
const pem = generateKeyPairSync('rsa', { modulusLength: 2048 })
  .privateKey.export({ type: 'pkcs8', format: 'pem' })
  .toString();
const gKey = JSON.stringify({
  client_email: 'bot@p.iam.gserviceaccount.com',
  private_key: pem,
});

describe('пробы поисковиков', () => {
  it('нет ключа — не настроено, без сети', async () => {
    const f = fakeFetch([]);
    for (const p of [
      yandexWebmasterProbe({}, { fetchImpl: f }),
      googleSearchConsoleProbe({}, { fetchImpl: f }),
      bingWebmasterProbe({}, { fetchImpl: f }),
    ])
      expect(await p.run()).toEqual({ ok: true, detail: 'не настроено' });
    expect(f).not.toHaveBeenCalled();
  });

  it('Яндекс: токен принят и отклонён', async () => {
    const env = { YANDEX_WEBMASTER_TOKEN: 'tok-secret' };
    const ok = fakeFetch([['/v4/user', 200, fx('yandex-webmaster-user')]]);
    expect((await yandexWebmasterProbe(env, { fetchImpl: ok }).run()).ok).toBe(
      true,
    );
    const bad = fakeFetch([['/v4/user', 401, {}]]);
    const r = await yandexWebmasterProbe(env, { fetchImpl: bad }).run();
    expect(r.ok).toBe(false);
    expect(r.detail).not.toContain('tok-secret');
    const forbidden = fakeFetch([
      ['/v4/user', 403, { error_code: 'ACCESS_FORBIDDEN' }],
    ]);
    const f = await yandexWebmasterProbe(env, { fetchImpl: forbidden }).run();
    expect(f.ok).toBe(false);
    expect(f.detail).toContain('нет права «Получение информации о сайтах»');
  });

  it('Google: оба сайта видны — ok; иначе подсказка добавить client_email', async () => {
    const env = { GOOGLE_SEARCH_CONSOLE_KEY: gKey };
    const token = fx('google-search-console-oauth-token');
    const ok = fakeFetch([
      ['oauth2', 200, token],
      ['/sites', 200, fx('google-search-console-sites')],
    ]);
    expect(
      (await googleSearchConsoleProbe(env, { fetchImpl: ok }).run()).ok,
    ).toBe(true);
    const none = fakeFetch([
      ['oauth2', 200, token],
      ['/sites', 200, { siteEntry: [] }],
    ]);
    const r = await googleSearchConsoleProbe(env, { fetchImpl: none }).run();
    expect(r.ok).toBe(false);
    expect(r.detail).toContain('bot@p.iam.gserviceaccount.com');
  });

  it('Bing: сайт не виден — красная, ключ в тексте не светится', async () => {
    const env = { BING_WEBMASTER_API_KEY: 'bing-secret' };
    const ok = fakeFetch([
      ['GetUserSites', 200, fx('bing-webmaster-user-sites')],
    ]);
    expect((await bingWebmasterProbe(env, { fetchImpl: ok }).run()).ok).toBe(
      true,
    );
    const bad = fakeFetch([['GetUserSites', 403, {}]]);
    const r = await bingWebmasterProbe(env, { fetchImpl: bad }).run();
    expect(r.ok).toBe(false);
    expect(r.detail).not.toContain('bing-secret');
  });
});
