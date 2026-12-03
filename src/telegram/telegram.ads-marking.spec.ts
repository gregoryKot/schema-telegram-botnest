import {
  adsBroadcastText,
  parseAdsCommand,
  prepareBroadcast,
  withEridLinks,
} from './telegram.ads-marking';

describe('parseAdsCommand — ERID и рекламодатель обязательны', () => {
  it('разбирает три части; `|` в тексте остаётся тексту', () => {
    expect(
      parseAdsCommand('2SDnjc7x | ИП Котов, ИНН 7701234567. | скидка | 20%'),
    ).toEqual({
      ok: true,
      erid: '2SDnjc7x',
      advertiser: 'ИП Котов, ИНН 7701234567',
      body: 'скидка | 20%',
    });
  });

  it('рекламодатель с сайтом вместо ИНН проходит', () => {
    expect(parseAdsCommand('abcd1234 | Школа, school.ru | текст').ok).toBe(
      true,
    );
  });

  it.each([
    ['только текст', 'консультации со скидкой', /Нет ERID/],
    ['ERID с кириллицей', 'абв123 | ООО Р, ИНН 7701234567 | т', /ERID/],
    ['ERID короткий', 'ab1 | ООО Р, ИНН 7701234567 | т', /ERID/],
    ['ERID с пробелом', 'ab 12345 | ООО Р, ИНН 7701234567 | т', /ERID/],
    [
      'ERID длиннее 64',
      `${'a'.repeat(65)} | ООО Р, ИНН 7701234567 | т`,
      /ERID/,
    ],
    ['рекламодатель без ИНН и сайта', 'abcd1234 | ООО Ромашка | т', /ИНН/],
    ['ИНН из 11 цифр', 'abcd1234 | ООО Р, 77012345678 | т', /ИНН/],
    ['рекламодатель длиннее 200', `abcd1234 | ${'я'.repeat(201)} | т`, /200/],
    ['пустой текст', 'abcd1234 | ООО Р, ИНН 7701234567 |  ', /пустой/],
  ])('%s — отказ с подсказкой формата', (_, raw, why) => {
    const r = parseAdsCommand(raw);
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.error).toMatch(why);
      expect(r.error).toContain('/broadcast_ads <ERID>');
    }
  });
});

describe('withEridLinks — ссылки в рекламе с параметром erid', () => {
  it.each([
    ['https://a.ru/x', 'https://a.ru/x?erid=T1'],
    ['https://a.ru/x?u=1', 'https://a.ru/x?u=1&erid=T1'],
    ['https://a.ru/x#f', 'https://a.ru/x?erid=T1#f'],
    ['см. https://a.ru/x.', 'см. https://a.ru/x?erid=T1.'],
    ['https://a.ru/?erid=OLD', 'https://a.ru/?erid=OLD'],
    ['без ссылок', 'без ссылок'],
  ])('%s', (src, out) => {
    expect(withEridLinks(src, 'T1')).toBe(out);
  });
});

it('adsBroadcastText — пометка, рекламодатель, erid и отказ', () => {
  expect(
    adsBroadcastText({
      erid: 'T1',
      advertiser: 'ИП Котов, ИНН 7701234567',
      body: 'запись: https://a.ru',
    }),
  ).toBe(
    'Реклама. ИП Котов, ИНН 7701234567. erid: T1\n\nзапись: https://a.ru?erid=T1\n\nОтказаться от рекламных сообщений: /ads_off',
  );
});

describe('prepareBroadcast', () => {
  it('служебная — текст как есть, без маркировки; пустая — отказ', () => {
    expect(prepareBroadcast('service', 'новое', 'broadcast')).toEqual({
      ok: true,
      row: { text: 'новое', erid: null, advertiser: null },
    });
    expect(prepareBroadcast('service', '', 'broadcast').ok).toBe(false);
  });

  it('рекламная — erid и рекламодатель в строке запуска', () => {
    const r = prepareBroadcast(
      'ads',
      'T1xy | сайт a.ru | текст',
      'broadcast_ads',
    );
    expect(r).toMatchObject({
      ok: true,
      row: { erid: 'T1xy', advertiser: 'сайт a.ru' },
    });
    expect(prepareBroadcast('ads', '', 'broadcast_ads').ok).toBe(false);
  });
});
