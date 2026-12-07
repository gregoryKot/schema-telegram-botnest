// Блок «Роботы» в /stats: пустая БД — честная фраза без нулей и NaN;
// непустая — сначала прочитанные страницы, служебные файлы отдельно и с
// пояснением, по роботу строка, отказы отдельно.
import type { CrawlerVisitMeta } from '../analytics/crawler-visit.meta';
import {
  aggregateCrawlerVisits,
  formatCrawlerMetrics,
} from './crawler-metrics.format';

const row = (over: Partial<CrawlerVisitMeta>): CrawlerVisitMeta => ({
  bot: 'GPTBot',
  page: 'home',
  site: 'main',
  hits: 1,
  ok: 1,
  redirect: 0,
  limited: 0,
  missing: 0,
  error: 0,
  ...over,
});

describe('formatCrawlerMetrics', () => {
  it('пустая БД: одна фраза, без нулей, NaN и undefined', () => {
    const text = formatCrawlerMetrics(aggregateCrawlerVisits([]));
    expect(text).toBe(
      '🤖 <b>Роботы нейросетей и поисковиков</b>\n' +
        'За 7 дней ни один робот нейросети или поисковика не заходил (счёт записывается раз в час).',
    );
    expect(text).not.toMatch(/NaN|undefined|null| 0 /);
  });

  it('первым — прочитанные страницы, файлы вторым числом и с пояснением', () => {
    const text = formatCrawlerMetrics(
      aggregateCrawlerVisits([
        row({ bot: 'OAI-SearchBot', hits: 1, ok: 1 }),
        row({ bot: 'YandexBot', page: 'articles', hits: 3, ok: 3 }),
        row({ bot: 'YandexBot', page: 'render', hits: 20, ok: 20 }),
        row({ bot: 'YandexBot', page: 'service', hits: 2, ok: 2 }),
        row({
          bot: 'YandexBot',
          page: 'other',
          site: 'practice',
          hits: 1,
          ok: 0,
          redirect: 1,
        }),
      ]),
    );
    const lines = text.split('\n');
    expect(lines[1]).toBe('За 7 дней 2 робота прочитали 5 страниц сайта.');
    expect(lines[2]).toMatch(/^Ещё 22 файла — служебные: картинки, стили/);
    expect(lines[2]).toContain('это норма');
    expect(lines[3]).toBe(
      '• Яндекс: поиск и Алиса — 4 страницы (статьи 3, другие страницы 1) + 22 файла; на визитке 1',
    );
    expect(lines[4]).toBe('   переадресовано 1');
    expect(lines[5]).toBe('• ChatGPT: поиск — 1 страница (главная 1)');
    expect(text).not.toContain('стоит проверить');
    expect(text).toContain('её можно подделать');
  });

  it('робот с одними файлами — ниже читавших страницы, и без строки «Ещё» при нуле файлов', () => {
    const text = formatCrawlerMetrics(
      aggregateCrawlerVisits([
        row({ bot: 'Googlebot', page: 'render', hits: 50, ok: 50 }),
        row({ bot: 'ClaudeBot', hits: 1, ok: 1 }),
      ]),
    );
    const lines = text.split('\n');
    expect(lines[1]).toBe('За 7 дней 2 робота прочитали 1 страницу сайта.');
    expect(lines[3]).toMatch(/^• Claude: сбор текстов/);
    expect(lines[4]).toBe(
      '• Google: поиск и ИИ-ответы — 0 страниц + 50 файлов',
    );
    const onlyPages = formatCrawlerMetrics(
      aggregateCrawlerVisits([row({ hits: 21, ok: 21 })]),
    );
    expect(onlyPages).toContain(
      'За 7 дней 1 робот прочитал 21 страницу сайта.',
    );
    expect(onlyPages).not.toContain('Ещё');
  });

  it('отказы «слишком часто» и ошибки сервера — отдельной строкой и с подсказкой', () => {
    const text = formatCrawlerMetrics(
      aggregateCrawlerVisits([
        row({ bot: 'ClaudeBot', hits: 4, ok: 1, limited: 2, error: 1 }),
        row({ bot: 'ClaudeBot', page: 'articles', hits: 1, ok: 0, missing: 1 }),
      ]),
    );
    expect(text).toContain(
      '   не найдено 1, отказ «слишком часто» 2, ошибка сервера 1',
    );
    expect(text).toContain(
      'Отказы и ошибки — сайт не отдал роботу страницу, стоит проверить.',
    );
  });
});
