// Новая игра «Неделя»: главы (meta.chapter) и места зова (meta.from) живут в
// своих реестрах — воронка старой игры по GAME_* их не видит. Вышли все пять глав.
export const WEEK_CHAPTERS = ['mon', 'wed', 'fri', 'sun', 'first'] as const;
export const WEEK_CTA_PLACES = ['hook', 'final', 'menu'] as const;

export const WEEK_CHAPTER_SET: ReadonlySet<string> = new Set(WEEK_CHAPTERS);
export const WEEK_CTA_PLACE_SET: ReadonlySet<string> = new Set(WEEK_CTA_PLACES);
