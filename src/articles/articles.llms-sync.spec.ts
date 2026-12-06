// llms.txt пишется руками, статьи — в сиде: сверка, чтобы новая статья не потерялась для ИИ-поиска.
import { readFileSync } from 'fs';
import { join } from 'path';
import { ARTICLE_SEED } from './articles.seed';

const LLMS = readFileSync(
  join(__dirname, '../../webapp/public/llms.txt'),
  'utf8',
);
const ARTICLE_LINK =
  /\]\(https:\/\/schemehappens\.ru\/articles\/([a-z0-9-]+)\)/g;

function llmsArticleSlugs(text: string): string[] {
  return [...text.matchAll(ARTICLE_LINK)].map((m) => m[1]);
}

describe('llms.txt ↔ сид статей', () => {
  const linked = llmsArticleSlugs(LLMS);
  const seeded = ARTICLE_SEED.map((a) => a.slug);

  it('каждая статья сида есть в llms.txt', () => {
    expect(seeded.filter((s) => !linked.includes(s))).toEqual([]);
  });

  it('в llms.txt нет ссылок на статьи, которых нет в сиде, и нет повторов', () => {
    expect(linked.filter((s) => !seeded.includes(s))).toEqual([]);
    expect(linked.length).toBe(new Set(linked).size);
  });

  it('разбор ссылок ловит и пропуск, и лишнюю ссылку', () => {
    const sample =
      '- [A](https://schemehappens.ru/articles/a-b)\n- [Статьи](https://schemehappens.ru/articles)';
    expect(llmsArticleSlugs(sample)).toEqual(['a-b']);
  });
});
