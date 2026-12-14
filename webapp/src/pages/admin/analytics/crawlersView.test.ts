import { describe, it, expect } from 'vitest';
import type { AdminCrawlerBot } from '../../../../../shared/src/analytics/crawlers';
import { crawlersView, filesWord, pagesWord, restLabel } from './crawlersView';

const bot = (over: Omit<Partial<AdminCrawlerBot>, 'pages'> & { pages?: Partial<AdminCrawlerBot['pages']> }): AdminCrawlerBot => ({
  bot: 'YandexBot', label: 'Яндекс: поиск и Алиса', hits: 0, practice: 0, redirect: 0, limited: 0, missing: 0, error: 0,
  ...over,
  pages: { home: 0, articles: 0, tests: 0, service: 0, render: 0, other: 0, ...over.pages },
});

describe('crawlersView', () => {
  it('пусто — нули и ни одной строки', () => {
    const v = crawlersView({ days: 7, bots: [] });
    expect([v.pages, v.files, v.rows, v.top, v.rest, v.readers, v.leader]).toEqual([0, 0, [], [], [], 0, '']);
    expect(v.summary).toBe('Страницы не читал ни один робот, только файлы.');
  });

  it('страницы отдельно от файлов; полоса — доля от самого читающего', () => {
    const v = crawlersView({ days: 7, bots: [
      bot({ pages: { home: 105, articles: 18, render: 900, service: 200 } }),
      bot({ bot: 'GPTBot', label: 'ChatGPT', pages: { other: 41, render: 100 } }),
      bot({ bot: 'Googlebot', label: 'Google', pages: { render: 3 } }),
    ] });
    expect(v.pages).toBe(164);
    expect(v.files).toBe(1203);
    expect(v.rows.map((r) => [r.pages, r.files, r.pct])).toEqual([[123, 1100, 100], [41, 100, 33], [0, 3, 0]]);
    expect(v.rows[0].read).toBe('главная 105 · статьи 18');
    expect(v.rows[2].read).toBe('');
    expect([v.rows[0].name, v.rows[0].role]).toEqual(['Яндекс', 'поиск и Алиса']);
    expect([v.rows[1].name, v.rows[1].role]).toEqual(['ChatGPT', '']);
  });

  it('проблемы словами; тревога только на отказах и ошибках сервера', () => {
    const [missingOnly, limited] = crawlersView({ days: 7, bots: [
      bot({ missing: 3, redirect: 2 }),
      bot({ limited: 1 }),
    ] }).rows;
    expect(missingOnly.problems).toBe('не найдено 3 · переадресовано 2');
    expect(missingOnly.alarm).toBe(false);
    expect(missingOnly.alarmText).toBe('');
    expect(limited.alarm).toBe(true);
    expect(limited.alarmText).toBe('отказ «слишком часто» 1');
    expect(limited.problems).toBe('');
  });

  it('топ-4, остальные в rest; красное из скрытых поднимается; сводка фразой', () => {
    const bots = ['A', 'B', 'C', 'D', 'E', 'F'].map((n, i) => bot({ bot: n, label: `${n}: поиск`, pages: { articles: 60 - i * 10 }, missing: i === 4 ? 2 : 0, error: i === 5 ? 1 : 0 }));
    const v = crawlersView({ days: 7, bots });
    expect(v.top.map((r) => r.bot)).toEqual(['A', 'B', 'C', 'D']);
    expect(v.rest.map((r) => r.bot)).toEqual(['E', 'F']);
    expect(v.hiddenAlarms.map((r) => r.bot)).toEqual(['F']);
    expect(v.minor).toEqual([{ name: 'E', text: 'не найдено 2' }]);
    expect([v.readers, v.leader]).toEqual([6, 'A']);
    expect(v.summary).toBe('210 страниц прочитали 6 роботов. Больше всех — A.');
    expect(restLabel(2)).toBe('Ещё 2 робота и служебные файлы');
  });

  it('один робот и одна страница: склонение в сводке', () => {
    expect(crawlersView({ days: 7, bots: [bot({ label: 'Яндекс', pages: { home: 1 } })] }).summary).toBe('1 страницу прочитал 1 робот. Больше всех — Яндекс.');
  });

  it('склонение', () => {
    expect([pagesWord(1), pagesWord(3), pagesWord(11), pagesWord(1379)]).toEqual(['1 страница', '3 страницы', '11 страниц', '1\u00a0379 страниц']);
    expect([filesWord(21), filesWord(1003)]).toEqual(['21 файл', '1\u00a0003 файла']);
  });
});
