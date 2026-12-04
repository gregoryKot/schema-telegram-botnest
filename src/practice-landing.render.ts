import { esc } from './articles/article-seo.render';
import { DEFAULTS } from './booking/landing-price';
import { formatPrice } from './booking/price-region';
import {
  APPROACH,
  BOUNDARIES,
  BOUNDARY_TERMS,
  EDUCATION_GROUPS,
  FAQ_ITEMS,
  INTRO_FEATURES,
  PRACTICE_LEAD,
  PRACTICE_NAME,
  PRACTICE_ROWS as R,
  SESSION_FEATURES,
  STEPS,
  TRUST,
  WORK_THEMES,
} from './practice-landing.content';

// HTML главной kotlarewski.gr для робота без JS: текст страницы из одного
// источника (practice-landing.content.ts), порядок строк — как на «Табличке».
// Цена — рубли по умолчанию: landingPriceText подменит её ценой из админки.

const TG = 'https://t.me/kotlarewski';
const ARTICLES = 'https://schemehappens.ru/articles';

const p = (s: string): string => `<p>${esc(s)}</p>`;
const pair = (term: string, text: string): string =>
  `<h3>${esc(term)}</h3>${p(text)}`;
const list = (items: readonly string[]): string =>
  `<ul>${items.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>`;
const section = (title: string, ...body: string[]): string =>
  `<section><h2>${esc(title)}</h2>${body.join('')}</section>`;

const education = (): string =>
  EDUCATION_GROUPS.map(
    (g) =>
      `<h3>${esc(g.title)}</h3><ul>` +
      g.items
        .map((it) => {
          const place = it.placeUrl
            ? `<a href="${esc(it.placeUrl)}">${esc(it.place)}</a>`
            : esc(it.place);
          return `<li>${esc(it.year)}: ${esc(it.title)}, ${place} · ${esc(it.note)}</li>`;
        })
        .join('') +
      `</ul>`,
  ).join('');

/** Содержимое #root главной визитки для робота: чистая функция, текст статичен. */
export function buildPracticeBody(): string {
  const price = formatPrice(DEFAULTS.RUB, 'RUB');
  const l = PRACTICE_LEAD;
  const intro = (r: { intro: readonly string[] }): string =>
    r.intro.map(p).join('');
  return (
    `<main><h1>${esc(PRACTICE_NAME.join(' '))}</h1>` +
    p(l.before + l.mark + l.after) +
    section(
      R.work.label,
      intro(R.work),
      ...WORK_THEMES.map((t) => pair(t.title, t.text)),
    ) +
    section(
      R.approach.label,
      intro(R.approach),
      ...APPROACH.map(([t, x]) => pair(t, x)),
    ) +
    section(R.education.label, intro(R.education), education()) +
    section(
      R.trust.label,
      intro(R.trust),
      ...TRUST.map((t) => pair(t.title, t.text)),
    ) +
    section(
      R.process.label,
      `<ol>${STEPS.map(([t, x]) => `<li><h3>${esc(t)}</h3>${p(x)}</li>`).join('')}</ol>`,
    ) +
    section(
      R.prices.label,
      `<h3>Знакомство</h3>${p('Бесплатно, 15 минут')}${list(INTRO_FEATURES)}`,
      `<h3>Сессия</h3>${p(`${price}, 50 минут`)}${list(SESSION_FEATURES)}`,
    ) +
    section(
      R.boundaries.label,
      intro(R.boundaries),
      ...BOUNDARIES.map((b, i) => pair(BOUNDARY_TERMS[i], b)),
      p(R.boundaries.outro),
    ) +
    section(
      R.faq.label,
      ...FAQ_ITEMS.map((f) => pair(f.q, f.a.replace('{PRICE}', price))),
    ) +
    `<p>Telegram: <a href="${TG}">${TG}</a>. Статьи: <a href="${ARTICLES}">${ARTICLES}</a></p>` +
    `</main>`
  );
}
