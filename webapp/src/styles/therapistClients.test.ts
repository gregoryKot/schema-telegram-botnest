// @vitest-environment node
// «Все клиенты» терапевта. QA 2026-11: длинное имя в карточке клиента рвалось
// посреди слова в 3–4 строки (overflow-wrap: anywhere). CSS в jsdom не
// исполняется, поэтому сверяем строки therapist-clients.css (приём safeTop.test.ts).
// b29: «Константин Констант…» в строке — имя переносится на вторую строку по словам.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const css = readFileSync(join(__dirname, 'therapist-clients.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const rule = (sel: string) =>
  css.match(new RegExp(`(?:^|[}\\s])${sel.replace(/[.-]/g, '\\$&')}\\s*\\{([^}]*)\\}`))?.[1] ?? '';

describe('therapist-clients.css: имя в карточке клиента', () => {
  it('.tc-name — до двух строк по словам, многоточие на третьей, без overflow-wrap: anywhere', () => {
    const d = rule('.tc-name');
    expect(d).toContain('-webkit-line-clamp: 2');
    expect(d).toContain('overflow: hidden');
    expect(d).not.toContain('white-space: nowrap');
    expect(d).not.toContain('anywhere');
  });
  it('#1840: клиент — лист .pp-paper целиком кнопкой, без белого листа, тени и рамки; 2 колонки, на телефоне одна', () => {
    const paper = rule('.pp-paper.tc-paper');
    expect(paper).toContain('border: 0');
    expect(paper).not.toMatch(/box-shadow|background:/);
    expect(rule('.tc-paper')).toBe(''); // свойства .pp-paper — на два класса, порядок чанков не решает спор
    expect(rule('.tc-papers')).toContain('repeat(2, minmax(0, 1fr))');
    expect(css).toMatch(/@media \(max-width: 767px\)[\s\S]*\.tc-papers \{ grid-template-columns: minmax\(0, 1fr\)/);
    const markup = readFileSync(join(__dirname, '../components/therapist/ClientCard.tsx'), 'utf8');
    expect(markup).toContain('className="pp-paper tc-paper"');
    expect(markup).not.toMatch(/pp-leaf/);
    const list = readFileSync(join(__dirname, '../components/therapist/ClientListView.tsx'), 'utf8');
    expect(list).not.toContain('pp-leaf');
  });
  it('схемы — тихий текст, не пилюля: без фона, рамки и скругления', () => {
    expect(rule('.tc-schemas')).not.toMatch(/background|border|radius|padding/);
    expect(css).not.toMatch(/\.tc-(chip|pill)\b/);
  });
  it('колонка имени в сетке сжимается: .tc-name — min-width: 0', () => {
    expect(rule('.tc-name')).toContain('min-width: 0');
  });
});
