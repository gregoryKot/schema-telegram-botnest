// @vitest-environment node
// Поле свободного текста — общее .ds-textarea с модификатором .ds-textarea--prose (paper-app.css): тихая плитка
// ролью --type-text (правило №3, docs/STYLE.md). Белого листа .pa-field больше нет: экран задаёт только высоту и раскладку.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { allCssRules, readCss } from './cssRules.test-helpers';

/** Класс экрана рядом с полем → файл компонента, где он стоит в className. */
const USERS = {
  'sd-note-area': 'components/NoteSheet.tsx',
  'cq-field': 'components/caseFlow/CaseSceneStep.tsx',
  'qe-area': 'components/diary/quickEntry/QuickWriteStep.tsx',
  'sk-fc-field': 'components/flashcard/FlashcardSteps.tsx',
  'ex2-place-input': 'components/exercises/SafePlaceEx.tsx',
} as const;
/** Вид поля, который принадлежит .ds-textarea--prose: экран его не переопределяет. */
const LOOK = /(?:^|;)\s*(background|background-color|box-shadow|border|border-radius|border-color|outline|font|font-family)\s*:/;

const rules = allCssRules();
const subject = (sel: string) => sel.split(/[\s>+~]+/).pop() ?? '';

describe('поле свободного текста — общее .ds-textarea--prose', () => {
  it.each(Object.entries(USERS))('%s: в className рядом с ds-textarea ds-textarea--prose', (cls, file) => {
    const src = readFileSync(join(__dirname, '..', file), 'utf8');
    expect(src, file).toContain(`className="ds-textarea ds-textarea--prose ${cls}"`);
  });

  it.each(Object.keys(USERS))('%s: экран не рисует свой вид поля (фон, тень, рамка, шрифт)', (cls) => {
    const own = rules.filter((r) => r.selectors.some((s) => new RegExp(`\\.${cls}(?![\\w-])`).test(subject(s))) && LOOK.test(r.body));
    expect(own.map((r) => `${r.f} ${r.selectors.join(', ')} { ${r.body.trim()} }`)).toEqual([]);
  });

  it('вид: плитка и кольцо фокуса — от общего .ds-textarea; свои только роль текста и рост с текстом', () => {
    const base = readCss('paper-app.css').find((r) => r.selectors.includes('.ds-textarea.ds-textarea--prose'));
    expect(base?.body).toMatch(/var\(--type-text\)/);
    expect(base?.body).toMatch(/field-sizing:\s*content/);
    expect(base?.body).not.toMatch(/background|box-shadow|border/);
  });

  it('белого листа .pa-field нет ни в CSS, ни в разметке', () => {
    expect(rules.filter((r) => r.selectors.some((s) => s.includes('.pa-field'))).map((r) => r.f)).toEqual([]);
  });

  it('тетрадь благодарности — строки-плитки: фокус показывает строка одним кольцом', () => {
    const row = readCss('diary-gratitude.css').find((r) => r.selectors.includes('.sd-grat-row:focus-within'));
    expect(row?.body).toContain('box-shadow: inset 0 0 0 1px var(--accent), 0 0 0 1px var(--accent)');
    const sheet = readCss('diary-gratitude.css').find((r) => r.selectors.includes('.sd-grat-sheet'));
    expect(sheet?.body).not.toMatch(/background|box-shadow|border/);
  });
});
