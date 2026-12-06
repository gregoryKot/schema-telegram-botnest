// №21: ключи Яндекс.Вебмастера, Google Search Console и Bing Webmaster — живой
// лёгкий вызов; без ключа проба молчит («не настроено»). Не про доступность.
import { yandexUserId } from '../../search-console/yandex-webmaster.client';
import { yandexErrorText } from '../../search-console/yandex-errors';
import {
  googleAccessToken,
  listGoogleSites,
  parseServiceAccountKey,
  pickSiteUrl,
} from '../../search-console/google-search-console.client';
import {
  bingUserSites,
  parseUserSites,
} from '../../search-console/bing-webmaster.client';
import { describeError, type ClientDeps } from '../../search-console/http';
import {
  SEARCH_SITES,
  searchKeys,
} from '../../search-console/search-console.types';
import { Probe, ProbeResult } from './types';

type Env = Record<string, string | undefined>;
const NOT_SET: ProbeResult = { ok: true, detail: 'не настроено' };

function probe(
  id: string,
  title: string,
  check: () => Promise<ProbeResult>,
  secret: () => string | null,
): Probe {
  return {
    id,
    title,
    reportInHealth: false,
    retryOnce: true,
    async run() {
      if (!secret()) return NOT_SET;
      try {
        return await check();
      } catch (e) {
        return { ok: false, detail: describeError(e, [secret() ?? '']) };
      }
    },
  };
}

export function yandexWebmasterProbe(env?: Env, deps: ClientDeps = {}): Probe {
  const key = () => searchKeys(env).yandex;
  return probe(
    'yandex-webmaster',
    'Яндекс.Вебмастер: токен',
    async () => {
      const token = key() as string;
      const uid = await yandexUserId(token, deps).catch((e: unknown) => {
        throw new Error(yandexErrorText(e, 'user', token));
      });
      return uid === null
        ? { ok: false, detail: 'Яндекс не вернул user_id' }
        : { ok: true, detail: 'токен принят (живёт 6 месяцев)' };
    },
    key,
  );
}

export function googleSearchConsoleProbe(
  env?: Env,
  deps: ClientDeps = {},
): Probe {
  const key = () => searchKeys(env).google;
  return probe(
    'google-search-console',
    'Google Search Console: доступ сервисного аккаунта',
    async () => {
      const creds = parseServiceAccountKey(key() as string);
      if (!creds)
        return {
          ok: false,
          detail: 'ключ не разобрать: нужен JSON или base64',
        };
      const token = await googleAccessToken(creds, deps);
      const sites = await listGoogleSites(token, deps);
      const lost = SEARCH_SITES.filter((s) => !pickSiteUrl(sites, s));
      return lost.length
        ? {
            ok: false,
            detail: `не виден: ${lost.join(', ')}; добавить ${creds.client_email} пользователем в Search Console`,
          }
        : { ok: true, detail: 'оба сайта видны сервисному аккаунту' };
    },
    key,
  );
}

export function bingWebmasterProbe(env?: Env, deps: ClientDeps = {}): Probe {
  const key = () => searchKeys(env).bing;
  return probe(
    'bing-webmaster',
    'Bing Webmaster: ключ',
    async () => {
      const sites = await bingUserSites(key() as string, deps);
      const lost = SEARCH_SITES.filter((s) => !parseUserSites(sites, s));
      return lost.length
        ? { ok: false, detail: `не виден в аккаунте Bing: ${lost.join(', ')}` }
        : { ok: true, detail: 'оба сайта видны' };
    },
    key,
  );
}

export const searchConsoleProbes = (): Probe[] => [
  yandexWebmasterProbe(),
  googleSearchConsoleProbe(),
  bingWebmasterProbe(),
];
