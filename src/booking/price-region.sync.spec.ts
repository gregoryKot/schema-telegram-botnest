// Сверка бэкендовой копии региона цены со shared/src/booking/priceRegion.ts
// (правило №4 CLAUDE.md; бэкенд не импортирует shared/, см. client-timezone.ts)
// и контрольные значения самих функций. Сверка — по тексту от `export type
// PriceRegion` до конца файла, побайтно: строже и проще парсинга литералов,
// а шапка (комментарий про копию) у файлов своя.
import { readFileSync } from 'fs';
import { join } from 'path';
import {
  CURRENCIES,
  CURRENCY_SYMBOL,
  REGION_CURRENCY,
  currencyFromTimeZone,
  formatPrice,
  isPlacelessTimeZone,
  regionFromTimeZone,
  resolvePriceCurrency,
} from './price-region';

const SHARED = join(
  __dirname,
  '..',
  '..',
  'shared',
  'src',
  'booking',
  'priceRegion.ts',
);
const BACKEND = join(__dirname, 'price-region.ts');
const START = 'export type PriceRegion';

/** Текст файла от объявления PriceRegion до конца. */
function body(path: string): string {
  const src = readFileSync(path, 'utf8');
  const at = src.indexOf(START);
  if (at < 0) throw new Error(`Не нашёл «${START}» в ${path}`);
  return src.slice(at);
}

describe('price-region ↔ shared/src/booking/priceRegion', () => {
  it('текст от `export type PriceRegion` до конца совпадает побайтно', () => {
    expect(body(BACKEND)).toBe(body(SHARED));
  });
});

describe('regionFromTimeZone', () => {
  it.each([
    ['Europe/Moscow', 'RU'],
    ['Asia/Yekaterinburg', 'RU'],
    ['Asia/Vladivostok', 'RU'],
    ['Europe/Kaliningrad', 'RU'],
    ['Asia/Jerusalem', 'IL'],
    ['Asia/Tel_Aviv', 'IL'],
    ['Europe/Berlin', 'EU'],
    ['Europe/Minsk', 'RU'],
    ['Asia/Almaty', 'RU'],
    ['Asia/Qyzylorda', 'RU'],
    ['Asia/Bishkek', 'RU'],
    ['Asia/Dushanbe', 'RU'],
    ['Asia/Tashkent', 'RU'],
    ['Asia/Ashgabat', 'RU'],
    ['Asia/Yerevan', 'RU'],
    ['Asia/Baku', 'RU'],
    ['Asia/Tbilisi', 'RU'],
    ['Europe/Kyiv', 'RU'],
    ['Europe/Kiev', 'RU'],
    // Контроль: соседи не из списка — валюта по части света.
    ['Asia/Ulaanbaatar', 'INTL'],
    ['Europe/Chisinau', 'EU'],
    ['Atlantic/Canary', 'EU'],
    ['America/New_York', 'INTL'],
    ['Asia/Bangkok', 'INTL'],
    ['Australia/Sydney', 'INTL'],
    // Р5 (2026-11-08): пояс без места — «неизвестен», рубли.
    ['UTC', 'RU'],
    ['Etc/UTC', 'RU'],
    ['GMT', 'RU'],
    ['Etc/GMT', 'RU'],
    ['Etc/Universal', 'RU'],
    ['Etc/GMT-0', 'RU'],
    ['Zulu', 'RU'],
    ['Etc/GMT+10', 'INTL'],
    ['Etc/GMT-3', 'INTL'],
  ])('%s → %s', (tz, region) => {
    expect(regionFromTimeZone(tz)).toBe(region);
  });

  it.each([undefined, null, '', 'мусор', 'Not/AZone', 'moscow'])(
    'пусто или не похоже на пояс (%p) → RU: рубли и онлайн-оплата, как до введения регионов',
    (tz) => {
      expect(regionFromTimeZone(tz as string | null | undefined)).toBe('RU');
    },
  );

  it('Израиль не попадает в «остальную Азию», а Москва — в «остальную Европу»', () => {
    expect(regionFromTimeZone('Asia/Jerusalem')).not.toBe('INTL');
    expect(regionFromTimeZone('Europe/Moscow')).not.toBe('EU');
  });
});

describe('currencyFromTimeZone', () => {
  it.each([
    ['Europe/Moscow', 'RUB'],
    ['Asia/Jerusalem', 'ILS'],
    ['Europe/Paris', 'EUR'],
    ['Asia/Dubai', 'USD'],
    [undefined, 'RUB'],
  ])('%s → %s', (tz, currency) => {
    expect(currencyFromTimeZone(tz)).toBe(currency);
  });

  it('у каждого региона есть валюта из списка, у каждой валюты — знак', () => {
    for (const c of Object.values(REGION_CURRENCY)) {
      expect(CURRENCIES).toContain(c);
    }
    for (const c of CURRENCIES) expect(CURRENCY_SYMBOL[c]).toBeTruthy();
  });
});

// Р5: явный выбор валюты действует только при поясе без места.
describe('isPlacelessTimeZone / resolvePriceCurrency', () => {
  it.each(['UTC', 'Etc/UTC', 'GMT', 'Etc/GMT-0', 'Zulu'])(
    '%s — без места',
    (tz) => {
      expect(isPlacelessTimeZone(tz)).toBe(true);
    },
  );

  it.each([undefined, null, '', 'Europe/Moscow', 'Etc/GMT-3', 'мусор'])(
    '%p — не «без места»',
    (tz) => {
      expect(isPlacelessTimeZone(tz)).toBe(false);
    },
  );

  it.each([
    ['UTC', 'EUR', 'EUR'],
    ['Etc/UTC', 'ILS', 'ILS'],
    ['GMT', 'USD', 'USD'],
    ['UTC', 'RUB', 'RUB'],
    ['UTC', undefined, 'RUB'],
    ['UTC', null, 'RUB'],
    ['Europe/Moscow', 'EUR', 'RUB'],
    ['Asia/Bangkok', 'EUR', 'USD'],
    ['Asia/Jerusalem', 'USD', 'ILS'],
    [undefined, 'EUR', 'RUB'],
  ] as const)('пояс %p, выбор %p → %s', (tz, chosen, currency) => {
    expect(resolvePriceCurrency(tz, chosen)).toBe(currency);
  });

  it('мусор вместо валюты при поясе без места — рубли', () => {
    expect(resolvePriceCurrency('UTC', 'XXX' as never)).toBe('RUB');
  });
});

describe('formatPrice', () => {
  it('рубли: разряды по-русски, знак после суммы', () => {
    expect(formatPrice(4000, 'RUB')).toBe(
      `${(4000).toLocaleString('ru-RU')} ₽`,
    );
    expect(formatPrice(4000, 'RUB').endsWith(' ₽')).toBe(true);
  });

  it('прочие валюты', () => {
    expect(formatPrice(70, 'USD')).toBe('70 $');
    expect(formatPrice(65, 'EUR')).toBe('65 €');
    expect(formatPrice(200, 'ILS')).toBe('200 ₪');
  });
});
