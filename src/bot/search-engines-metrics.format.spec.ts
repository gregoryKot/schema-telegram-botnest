import {
  emptySite,
  type SearchSnapshot,
} from '../search-console/search-console.types';
import { formatSearchEngines } from './search-engines-metrics.format';
import { parseSnapshot } from '../stats/search-engines-metrics.service';

const ALL = [
  'YANDEX_WEBMASTER_TOKEN',
  'GOOGLE_SEARCH_CONSOLE_KEY',
  'BING_WEBMASTER_API_KEY',
];
const site = {
  ...emptySite('schemehappens.ru'),
  indexed: 120,
  crawlErrors: 0,
  shows7: 50,
  clicks7: 3,
  shows28: 150,
  clicks28: 7,
  top: [{ query: 'a <b> & c', shows: 40, clicks: 2 }],
};

describe('formatSearchEngines', () => {
  it('нет снимка и нет ключей — «—», имена переменных, ссылка на инструкцию', () => {
    const t = formatSearchEngines(null, ALL);
    expect(t).toContain('<b>Поисковики</b>');
    expect(t).toContain('снимок появится после ночного обновления');
    for (const k of ALL) expect(t).toContain(k);
    expect(t).toContain('docs/open/owner.md');
  });

  it('полный снимок: числа, пары показы/клики, топ с экранированием', () => {
    const snap: SearchSnapshot = {
      fetchedAt: '2026-12-04T04:40:00.000Z',
      sources: [{ source: 'yandex', status: 'ok', sites: [site] }],
    };
    const t = formatSearchEngines(snap, [
      'GOOGLE_SEARCH_CONSOLE_KEY',
      'BING_WEBMASTER_API_KEY',
    ]);
    expect(t).toContain('Снимок от 2026-12-04 04:40');
    expect(t).toContain('в индексе 120 · ошибок обхода 0');
    expect(t).toContain(
      '7 дней: 50 показов / 3 клика · 28 дней: 150 показов / 7 кликов',
    );
    expect(t).toContain('«a &lt;b&gt; &amp; c» 40/2');
    expect(t).not.toContain('<b> &');
  });

  it('пустые числа — «—»; источник с ошибкой и сайт без данных показаны', () => {
    const snap: SearchSnapshot = {
      fetchedAt: '2026-12-04T04:40:00.000Z',
      sources: [
        {
          source: 'yandex',
          status: 'error',
          error: 'токен отклонён',
          sites: [],
        },
        {
          source: 'google',
          status: 'ok',
          sites: [
            emptySite('kotlarewski.gr'),
            emptySite('schemehappens.ru', 'нет в аккаунте'),
          ],
        },
      ],
    };
    const t = formatSearchEngines(snap, ['BING_WEBMASTER_API_KEY']);
    expect(t).toContain('<b>Яндекс</b>: — токен отклонён');
    expect(t).toContain('в индексе — · ошибок обхода —');
    expect(t).toContain('schemehappens.ru: — (нет в аккаунте)');
  });
});

describe('parseSnapshot', () => {
  it('битый или чужой JSON — как будто снимка нет', () => {
    expect(parseSnapshot('{oops')).toBeNull();
    expect(parseSnapshot('{"a":1}')).toBeNull();
    expect(parseSnapshot(null)).toBeNull();
    expect(parseSnapshot('{"fetchedAt":"x","sources":[]}')).not.toBeNull();
  });
});
