import { landingPriceText } from './booking/landing-price';
import {
  FAQ_ITEMS,
  PRACTICE_NAME,
  WORK_THEMES,
} from './practice-landing.content';
import { buildPracticeBody } from './practice-landing.render';

const body = buildPracticeBody();

describe('buildPracticeBody (визитка для робота без JS)', () => {
  it('имя в h1, ссылки на Telegram и статьи', () => {
    expect(body).toContain(`<h1>${PRACTICE_NAME.join(' ')}</h1>`);
    expect(body).toContain('href="https://t.me/kotlarewski"');
    expect(body).toContain('href="https://schemehappens.ru/articles"');
  });

  it('все вопросы FAQ и темы работы на месте, плейсхолдера цены нет', () => {
    for (const f of FAQ_ITEMS) expect(body).toContain(`<h3>${f.q}</h3>`);
    for (const t of WORK_THEMES) expect(body).toContain(`<h3>${t.title}</h3>`);
    expect(body).not.toContain('{PRICE}');
  });

  it('владелец не называется психологом или психотерапевтом', () => {
    expect(body).not.toMatch(/я\s+(—\s+)?(психолог|психотерапевт)/i);
    expect(body).not.toMatch(/(^|[>\s])(психолог|психотерапевт)\s+Григорий/i);
  });

  it('цена в тексте подменяется ценой из админки', () => {
    const out = landingPriceText(body, { RUB: 5000 });
    expect(out).not.toBe(body);
    expect(out).toMatch(/5\s000\s₽/);
  });
});
