import { generateKeyPairSync, verify } from 'node:crypto';
import { loadRecordedFixture } from '../test-support/recorded-fixture';
import { calls, fakeFetch } from '../test-support/fake-fetch.spec-helper';
import {
  fetchGoogleSnapshot,
  parseServiceAccountKey,
  parseTop,
  parseTotals,
  pickSiteUrl,
  signJwt,
} from './google-search-console.client';

const fx = (n: string) => JSON.parse(loadRecordedFixture(n));
const token = fx('google-search-console-oauth-token.json');
const sites = fx('google-search-console-sites.json');
const top = fx('google-search-console-query-top.json');
const total = fx('google-search-console-query-total.json');
const now = () => new Date('2026-12-04T12:00:00Z');

const { privateKey, publicKey } = generateKeyPairSync('rsa', {
  modulusLength: 2048,
});
const pem = privateKey.export({ type: 'pkcs8', format: 'pem' }).toString();
const keyJson = JSON.stringify({
  client_email: 'bot@p.iam.gserviceaccount.com',
  private_key: pem,
});

describe('ключ сервисного аккаунта и JWT', () => {
  it('принимает JSON как есть и base64; мусор — null', () => {
    const asJson = parseServiceAccountKey(keyJson);
    const asB64 = parseServiceAccountKey(
      Buffer.from(keyJson).toString('base64'),
    );
    expect(asJson?.client_email).toBe('bot@p.iam.gserviceaccount.com');
    expect(asB64).toEqual(asJson);
    expect(parseServiceAccountKey('не ключ')).toBeNull();
  });

  it('подпись RS256 проверяется открытым ключом, claims по документации', () => {
    const creds = parseServiceAccountKey(keyJson)!;
    const [h, c, s] = signJwt(creds, 1000).split('.');
    expect(
      verify(
        'RSA-SHA256',
        Buffer.from(`${h}.${c}`),
        publicKey,
        Buffer.from(s, 'base64url'),
      ),
    ).toBe(true);
    expect(JSON.parse(Buffer.from(c, 'base64url').toString())).toMatchObject({
      iss: 'bot@p.iam.gserviceaccount.com',
      scope: 'https://www.googleapis.com/auth/webmasters.readonly',
      aud: 'https://oauth2.googleapis.com/token',
      iat: 1000,
      exp: 4600,
    });
  });
});

describe('парсеры Search Console (фикстуры из документации)', () => {
  it('сайт: sc-domain в приоритете, неподтверждённый пропущен', () => {
    expect(pickSiteUrl(sites, 'schemehappens.ru')).toBe(
      'sc-domain:schemehappens.ru',
    );
    expect(pickSiteUrl(sites, 'kotlarewski.gr')).toBe(
      'https://kotlarewski.gr/',
    );
    expect(pickSiteUrl(sites, 'old.example.com')).toBeNull();
  });

  it('итоги и топ; rows нет — нули', () => {
    expect(parseTotals(total)).toEqual({ shows: 430, clicks: 15 });
    expect(parseTotals({})).toEqual({ shows: 0, clicks: 0 });
    expect(parseTop(top)[0]).toEqual({
      query: 'схема терапия',
      shows: 340,
      clicks: 12,
    });
  });
});

describe('fetchGoogleSnapshot', () => {
  it('обмен JWT на токен, три запроса на сайт, endDate = вчера', async () => {
    const f = fakeFetch([
      ['oauth2.googleapis.com', 200, token],
      ['/searchAnalytics/query', 200, total],
      ['/webmasters/v3/sites', 200, sites],
    ]);
    const snap = await fetchGoogleSnapshot(keyJson, { fetchImpl: f, now });
    expect(snap.status).toBe('ok');
    expect(snap.sites[0]).toMatchObject({
      indexed: null,
      shows7: 430,
      clicks28: 15,
    });
    const q = f.mock.calls.filter((c) =>
      String(c[0]).includes('/searchAnalytics/query'),
    );
    expect(q).toHaveLength(6);
    expect(JSON.parse(q[0][1]?.body as string)).toMatchObject({
      startDate: '2026-11-27',
      endDate: '2026-12-03',
    });
    expect(calls(f)[0]).toBe('https://oauth2.googleapis.com/token');
  });

  it('сайт не добавлен — пометка; отказ токена — ошибка без ключа', async () => {
    const f = fakeFetch([
      ['oauth2.googleapis.com', 200, token],
      ['/webmasters/v3/sites', 200, { siteEntry: [] }],
    ]);
    const snap = await fetchGoogleSnapshot(keyJson, { fetchImpl: f, now });
    expect(snap.sites.every((s) => s.missing)).toBe(true);

    const bad = fakeFetch([
      ['oauth2.googleapis.com', 400, { error: 'invalid_grant' }],
    ]);
    const err = await fetchGoogleSnapshot(keyJson, { fetchImpl: bad, now });
    expect(err.status).toBe('error');
    expect(JSON.stringify(err)).not.toContain('PRIVATE KEY');
  });
});
