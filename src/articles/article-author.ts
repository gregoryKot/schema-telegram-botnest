// Автор статей — одна сущность на обоих хостах: дом автора — визитка
// kotlarewski.gr (правило №19), там же узел Person в JSON-LD webapp/index.html.
// Общий для разметки статьи (article-seo.render.ts) и её страницы на сайте.

export const AUTHOR_URL = 'https://kotlarewski.gr';
export const AUTHOR_ID = `${AUTHOR_URL}/#person`;
export const AUTHOR_FULL_NAME = 'Котляревский Григорий Юрьевич';
export const AUTHOR_SAME_AS = [
  'https://t.me/kotlarewski',
  'https://t.me/SchemeHappens',
] as const;

/** Видимая строка автора под лидом статьи: «Автор — {name}{note}». */
export const ARTICLE_BYLINE = {
  lead: 'Автор — ',
  name: 'Григорий Котляревский',
  note: ', работает в подходе схема-терапия',
} as const;
