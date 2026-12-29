// @vitest-environment node
// К20 (#1674): ряд надписи не растёт от действий, вкладки не сжимаются. CSS в jsdom не исполняется — сверяем исходник.
import { describe, expect, it } from 'vitest';
import { readCss, type Rule } from './cssRules.test-helpers';

const decl = (rules: Rule[], sel: string): string => rules.filter((r) => r.selectors.includes(sel)).map((r) => r.body).join(' ');
describe('шапка страницы (PageHeader): имя на одной высоте', () => {
  const rules = readCss('ds-parts.css');
  it('зона нажатия 44 не раздвигает ряд надписи: 44 − 12 − 12 = 20', () => {
    expect(decl(rules, '.ds-page-head-top')).toMatch(/min-height:\s*20px/);
    expect(decl(rules, '.ds-page-head-actions')).toMatch(/margin:\s*-12px 0 -12px auto/);
  });
});

describe('вкладки: подпись не сжимается и не переносится', () => {
  const rules = readCss('line-tabs.css');
  it.each(['.lt-tab', '.lt-q'])('%s — nowrap', (sel) => expect(decl(rules, sel)).toMatch(/white-space:\s*nowrap/));
  it('пара вида справа на телефоне встаёт под ленту и не отнимает у неё ширину', () => {
    expect(decl(rules, '.lt:has(> .lt-aside) > .lt-strip')).toMatch(/flex:\s*1 1 100%/);
  });
  it('лента с прокруткой не сжимает вкладки', () => expect(decl(rules, '.lt-tab')).toMatch(/flex:\s*0 0 auto/));
});
