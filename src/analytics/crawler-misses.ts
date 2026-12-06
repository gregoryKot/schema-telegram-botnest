// Адреса, на которые робот получил 4xx, — строкой в лог при часовом сбросе
// (CrawlerHitsService). Событие crawler_visits хранит только раздел сайта, и
// по нему вопрос «какие адреса Bing видит как не найденные» не решался.
// Только путь без query, обрезанный; ключей не больше MAX_PATHS за час.

const MAX_PATHS = 30;
const MAX_PATH_LEN = 120;

export function createCrawlerMisses() {
  let seen = new Map<string, number>();

  function note(bot: string, site: string, path: string): void {
    const key = `${bot} ${site} ${path.slice(0, MAX_PATH_LEN)}`;
    if (!seen.has(key) && seen.size >= MAX_PATHS) return;
    seen.set(key, (seen.get(key) ?? 0) + 1);
  }

  /** Накопленное за час строками «робот сайт путь ×N» и обнулить. */
  function drain(): string[] {
    const out = [...seen].map(([k, n]) => (n > 1 ? `${k} ×${n}` : k));
    seen = new Map();
    return out;
  }

  return { note, drain };
}
