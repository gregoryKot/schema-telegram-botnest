import { readFileSync } from 'fs';
import { join } from 'path';
import { ARTICLE_SEED } from './articles.seed';
import { ARTICLE_SEED_ADHD } from './articles.seed.2026-12-adhd';
import { LLMS_ARTICLES_MARKER, withLlmsArticles } from './llms-articles';

const LLMS = readFileSync(
  join(__dirname, '../../webapp/public/llms.txt'),
  'utf8',
);
const ARTICLE_LINK =
  /\]\(https:\/\/schemehappens\.ru\/articles\/([a-z0-9-]+)\)/g;
const slugs = (text: string) =>
  [...text.matchAll(ARTICLE_LINK)].map((m) => m[1]);

describe('llms.txt: статьи из сида', () => {
  const served = withLlmsArticles(LLMS);

  it('в файле сборки ровно один маркер и ни одной ссылки на статью руками', () => {
    expect(LLMS.split(LLMS_ARTICLES_MARKER)).toHaveLength(2);
    expect(slugs(LLMS)).toEqual([]);
  });

  it('отданный llms.txt знает каждую статью сида ровно один раз', () => {
    const linked = slugs(served);
    expect([...linked].sort()).toEqual(ARTICLE_SEED.map((a) => a.slug).sort());
    expect(served).not.toContain(LLMS_ARTICLES_MARKER);
  });

  it('статьи о СДВГ — в своём разделе, после раздела о схема-терапии', () => {
    const adhdAt = served.indexOf('## Статьи о СДВГ у взрослых');
    expect(served.indexOf('## Статьи о схема-терапии')).toBeLessThan(adhdAt);
    expect(slugs(served.slice(adhdAt)).sort()).toEqual(
      ARTICLE_SEED_ADHD.map((a) => a.slug).sort(),
    );
  });

  it('текст без маркера не меняется', () => {
    expect(withLlmsArticles('# x\n')).toBe('# x\n');
  });
});
