// @vitest-environment node
// Меню «⋯» с длинным списком (20 фаз у пункта плана) обязано прокручиваться:
// без этого «Удалить пункт» уезжает за экран. jsdom не считает раскладку —
// сверяем объявления therapist-tabs.css с полем из dropdownPlace.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { MENU_MARGIN } from '../components/dropdownPlace';

const css = readFileSync(join(__dirname, 'therapist-tabs.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const rule = /\.ds-menu\.pl-menu\s*\{([^}]*)\}/.exec(css)?.[1] ?? '';

describe('меню «⋯» строки', () => {
  it('не выше экрана за вычетом полей и прокручивается', () => {
    expect(rule).toContain(`max-height: calc(100dvh - ${MENU_MARGIN * 2}px)`);
    expect(rule).toContain('overflow-y: auto');
  });

  it('длинное слово в названии фазы переносится, а не срезается', () => {
    expect(rule).toContain('overflow-wrap: anywhere');
  });
});
