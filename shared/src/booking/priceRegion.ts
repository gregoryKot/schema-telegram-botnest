// Цена сессии по стране посетителя (решение владельца): Россия и СНГ —
// рубли и онлайн-оплата через Robokassa, Израиль — шекели, остальная Европа —
// евро, остальной мир — доллары. Вне рублей онлайн-оплаты нет: бронь
// подтверждается сразу, об оплате владелец договаривается сам.
//
// Страна определяется по часовому поясу (IANA из Intl, тот же, что уходит в
// BookDto.clientTimeZone): геолокации по IP на хостинге нет, а пояс не зависит
// от VPN и уже собирается для уведомления админу. Неизвестный или пустой пояс —
// рубли: сайт русскоязычный, и это тот же фолбэк, что у resolveClientTimeZone.
//
// Бэкенд не импортирует shared/ (tsconfig.build.json, см. комментарий в
// src/booking/client-timezone.ts), поэтому в src/booking/price-region.ts живёт
// КОПИЯ этого модуля; синхронность проверяет src/booking/price-region.sync.spec.ts
// (правило №4 CLAUDE.md). Правишь здесь — правь там.

export type PriceRegion = 'RU' | 'IL' | 'EU' | 'INTL';
export type Currency = 'RUB' | 'ILS' | 'EUR' | 'USD';

export const CURRENCIES: readonly Currency[] = ['RUB', 'ILS', 'EUR', 'USD'];

export const REGION_CURRENCY: Record<PriceRegion, Currency> = {
  RU: 'RUB',
  IL: 'ILS',
  EU: 'EUR',
  INTL: 'USD',
};

/** Знак валюты после суммы, как принято в русском тексте: «4 000 ₽», «70 $». */
export const CURRENCY_SYMBOL: Record<Currency, string> = {
  RUB: '₽',
  ILS: '₪',
  EUR: '€',
  USD: '$',
};

/** Пояса России (IANA, запад → восток, включая устаревшие синонимы браузеров). */
export const RU_TIME_ZONES: readonly string[] = [
  'Europe/Kaliningrad',
  'Europe/Moscow',
  'Europe/Simferopol',
  'Europe/Kirov',
  'Europe/Volgograd',
  'Europe/Astrakhan',
  'Europe/Saratov',
  'Europe/Ulyanovsk',
  'Europe/Samara',
  'Asia/Yekaterinburg',
  'Asia/Omsk',
  'Asia/Novosibirsk',
  'Asia/Barnaul',
  'Asia/Tomsk',
  'Asia/Novokuznetsk',
  'Asia/Krasnoyarsk',
  'Asia/Irkutsk',
  'Asia/Chita',
  'Asia/Yakutsk',
  'Asia/Khandyga',
  'Asia/Vladivostok',
  'Asia/Ust-Nera',
  'Asia/Magadan',
  'Asia/Sakhalin',
  'Asia/Srednekolymsk',
  'Asia/Kamchatka',
  'Asia/Anadyr',
  'W-SU',
];

/** Пояса СНГ вне России: Беларусь, Казахстан, Киргизия, Таджикистан,
 * Узбекистан, Туркмения, Армения, Азербайджан — тоже рубли. */
export const CIS_TIME_ZONES: readonly string[] = [
  'Europe/Minsk',
  'Asia/Almaty',
  'Asia/Qyzylorda',
  'Asia/Qostanay',
  'Asia/Aqtobe',
  'Asia/Aqtau',
  'Asia/Atyrau',
  'Asia/Oral',
  'Asia/Bishkek',
  'Asia/Dushanbe',
  'Asia/Tashkent',
  'Asia/Samarkand',
  'Asia/Ashgabat',
  'Asia/Ashkhabad',
  'Asia/Yerevan',
  'Asia/Baku',
];

/** Пояса Израиля (канонический и синонимы). */
export const IL_TIME_ZONES: readonly string[] = [
  'Asia/Jerusalem',
  'Asia/Tel_Aviv',
  'Israel',
];

/** Европа вне `Europe/*`: острова и устаревшие имена зон. */
export const EU_EXTRA_TIME_ZONES: readonly string[] = [
  'Atlantic/Canary',
  'Atlantic/Madeira',
  'Atlantic/Azores',
  'Atlantic/Faroe',
  'Atlantic/Faeroe',
  'Atlantic/Reykjavik',
  'Atlantic/Jan_Mayen',
  'CET',
  'EET',
  'WET',
  'MET',
];

/** UTC и синонимы — пояс без места (защита от отпечатка, серверы): страна
 * неизвестна → рубли (решение владельца Р5, 2026-11-08). */
export const PLACELESS_TIME_ZONE =
  /^(Etc\/)?(UTC|UCT|Universal|Zulu|Greenwich|GMT([+-]?0)?)$/;

/** Регион цены по IANA-поясу; СНГ — как Россия, пустой/неизвестный/без места → 'RU'. */
export function regionFromTimeZone(tz: string | null | undefined): PriceRegion {
  if (!tz || PLACELESS_TIME_ZONE.test(tz)) return 'RU';
  if (RU_TIME_ZONES.includes(tz) || CIS_TIME_ZONES.includes(tz)) return 'RU';
  if (IL_TIME_ZONES.includes(tz)) return 'IL';
  if (tz.startsWith('Europe/') || EU_EXTRA_TIME_ZONES.includes(tz)) return 'EU';
  if (
    tz.startsWith('Asia/') ||
    tz.startsWith('America/') ||
    tz.startsWith('Africa/')
  )
    return 'INTL';
  if (
    tz.startsWith('Australia/') ||
    tz.startsWith('Pacific/') ||
    tz.startsWith('Indian/')
  )
    return 'INTL';
  if (
    tz.startsWith('Atlantic/') ||
    tz.startsWith('Antarctica/') ||
    tz.startsWith('Etc/')
  )
    return 'INTL';
  // Строка не похожа на IANA-пояс (мусор из запроса) — рубли, как у пустого.
  return 'RU';
}

/** Валюта цены по поясу — короткая форма для вызывающих. */
export function currencyFromTimeZone(tz: string | null | undefined): Currency {
  return REGION_CURRENCY[regionFromTimeZone(tz)];
}

/** Пояс без места (UTC и синонимы): страна неизвестна. Пустой — не такой. */
export function isPlacelessTimeZone(tz: string | null | undefined): boolean {
  return !!tz && PLACELESS_TIME_ZONE.test(tz);
}

/** Валюта цены (Р5): явный выбор посетителя действует только при поясе без
 * места — иначе цена определяется страной, а не выбором. Одна
 * функция на показ цены (сайт) и на бронь (сервер). */
export function resolvePriceCurrency(
  tz: string | null | undefined,
  chosen?: Currency | null,
): Currency {
  if (chosen && CURRENCIES.includes(chosen) && isPlacelessTimeZone(tz))
    return chosen;
  return currencyFromTimeZone(tz);
}

/** «4 000 ₽», «200 ₪», «70 $», «65 €» — разряды по-русски, знак после суммы. */
export function formatPrice(amount: number, currency: Currency): string {
  return `${amount.toLocaleString('ru-RU')} ${CURRENCY_SYMBOL[currency]}`;
}
