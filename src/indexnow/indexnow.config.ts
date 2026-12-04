// IndexNow: сайт сам сообщает поисковикам о новых и правленых страницах.
// Ключ по протоколу публичный — лежит файлом /<ключ>.txt на каждом хосте.
import { CANONICAL_HOST } from '../infra/canonical-host';
import { PRACTICE_ALIAS_HOSTS } from '../practice-domain.middleware';

type Env = Record<string, string | undefined>;

/** Яндекс принимает сам; api.indexnow.org раздаёт Bing и остальным участникам. */
export const INDEXNOW_ENDPOINTS = [
  'https://yandex.com/indexnow',
  'https://api.indexnow.org/indexnow',
] as const;

/** Формат ключа по протоколу: 8–128 знаков, латиница, цифры, дефис. */
export const INDEXNOW_KEY_RE = /^[a-zA-Z0-9-]{8,128}$/;

/** Ключ из INDEXNOW_KEY; пусто или неверный формат — IndexNow выключен. */
export function indexNowKey(env?: Env): string | null {
  const key = (env ? env.INDEXNOW_KEY : process.env.INDEXNOW_KEY)?.trim();
  return key && INDEXNOW_KEY_RE.test(key) ? key : null;
}

/** Хосты, на которых лежит файл ключа и чьи главные пингуются при деплое. */
export const INDEXNOW_HOSTS: readonly string[] = [
  CANONICAL_HOST,
  ...PRACTICE_ALIAS_HOSTS,
];

export const homeUrls = (): string[] =>
  INDEXNOW_HOSTS.map((host) => `https://${host}/`);
