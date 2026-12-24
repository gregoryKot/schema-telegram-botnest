// Маркировка рекламной рассылки (ст.18.1 38-ФЗ): токен ERID из ОРД и
// рекламодатель вводятся админом на каждую рассылку, без них отправки нет.
import type { BroadcastKind } from '../bot/ads-consent.service';
import { ADS_OFF_COMMAND } from './telegram.ads-consent.view';

export const ADS_FORMAT =
  '/broadcast_ads <ERID> | <рекламодатель: наименование и ИНН или сайт> | <текст>';

const ERID = /^[A-Za-z0-9]{4,64}$/;
const ADVERTISER_MAX = 200;
const INN = /(^|\D)(\d{10}|\d{12})(\D|$)/;
const SITE = /(https?:\/\/\S+|[a-zа-яё0-9-]+\.[a-zа-яё]{2,})/i;
const URL_IN_TEXT = /https?:\/\/[^\s<>"'«»]+/g;

export interface AdsMarking {
  erid: string;
  advertiser: string;
  body: string;
}

export type ParseResult =
  ({ ok: true } & AdsMarking) | { ok: false; error: string };

const fail = (why: string): ParseResult => ({
  ok: false,
  error: `${why}\n\nФормат: ${ADS_FORMAT}\nERID выдаёт ОРД на каждую рекламную рассылку.`,
});

/** Разбор `<ERID> | <рекламодатель> | <текст>`; `|` в тексте не мешает. */
export function parseAdsCommand(raw: string): ParseResult {
  const parts = raw.split('|');
  if (parts.length < 3) return fail('Нет ERID или рекламодателя.');
  const erid = parts[0].trim();
  const advertiser = parts[1].trim().replace(/\.+$/, '');
  const body = parts.slice(2).join('|').trim();
  if (!ERID.test(erid)) {
    return fail('ERID — от 4 до 64 латинских букв и цифр, без пробелов.');
  }
  if (advertiser.length < 3 || advertiser.length > ADVERTISER_MAX) {
    return fail(`Рекламодатель — от 3 до ${ADVERTISER_MAX} знаков.`);
  }
  if (!INN.test(advertiser) && !SITE.test(advertiser)) {
    return fail('У рекламодателя нужен ИНН (10 или 12 цифр) или сайт.');
  }
  if (!body) return fail('Текст рекламы пустой.');
  return { ok: true, erid, advertiser, body };
}

/** Ссылки в рекламе получают параметр erid (уже стоящий не дублируется). */
export function withEridLinks(text: string, erid: string): string {
  return text.replace(URL_IN_TEXT, (match) => {
    const url = match.replace(/[.,;:!?)]+$/, '');
    const tail = match.slice(url.length);
    const [base, hash] = url.split(/#(.*)/s, 2);
    if (/[?&]erid=/.test(base)) return match;
    const sep = base.includes('?') ? '&' : '?';
    return `${base}${sep}erid=${erid}${hash !== undefined ? `#${hash}` : ''}${tail}`;
  });
}

/** Пометка, рекламодатель, ERID и способ отказа — в каждой рекламной рассылке. */
export function adsBroadcastText(m: AdsMarking): string {
  return `Реклама. ${m.advertiser}. erid: ${m.erid}\n\n${withEridLinks(m.body, m.erid)}\n\nОтказаться от рекламных сообщений: /${ADS_OFF_COMMAND}`;
}

export type BroadcastPrep =
  | {
      ok: true;
      row: { text: string; erid: string | null; advertiser: string | null };
    }
  | { ok: false; error: string };

/** Текст запуска /broadcast или /broadcast_ads; реклама — только с маркировкой. */
export function prepareBroadcast(
  kind: BroadcastKind,
  raw: string,
  cmd: string,
): BroadcastPrep {
  if (kind === 'service') {
    return raw
      ? { ok: true, row: { text: raw, erid: null, advertiser: null } }
      : { ok: false, error: `Текст пустой. Формат: /${cmd} <сообщение>` };
  }
  const ad = parseAdsCommand(raw);
  if (!ad.ok) return ad;
  const { erid, advertiser } = ad;
  return { ok: true, row: { text: adsBroadcastText(ad), erid, advertiser } };
}
