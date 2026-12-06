import { createCrawlerMisses } from './crawler-misses';

describe('createCrawlerMisses', () => {
  it('повторы одного адреса — одной строкой со счётом; сброс обнуляет', () => {
    const m = createCrawlerMisses();
    m.note('bingbot', 'main', '/favicon.ico');
    m.note('bingbot', 'main', '/favicon.ico');
    m.note('YandexBot', 'practice', '/old');
    expect(m.drain()).toEqual([
      'bingbot main /favicon.ico ×2',
      'YandexBot practice /old',
    ]);
    expect(m.drain()).toEqual([]);
  });

  it('за час не больше 30 адресов, длинный путь обрезан', () => {
    const m = createCrawlerMisses();
    for (let i = 0; i < 40; i++) m.note('bingbot', 'main', `/p${i}`);
    m.note('bingbot', 'main', '/p0');
    const out = m.drain();
    expect(out).toHaveLength(30);
    expect(out[0]).toBe('bingbot main /p0 ×2');
    m.note('bingbot', 'main', `/${'a'.repeat(300)}`);
    expect(m.drain()[0].length).toBeLessThan(140);
  });
});
