// @vitest-environment jsdom
// Чипы сводки «Коротко» и «Главного»: знак — только у первого чипа серии одного знака (ревью g11 r1:
// три схемы одного домена подряд с тремя одинаковыми знаками читались штампом). Порядок чипов не меняется.
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { DigestChips } from './DigestChips';
import type { DigestItem } from './conceptDigestModel';
import { withPaper } from './conceptPaper.test-helpers';

const tags = (c: HTMLElement) =>
  Array.from(c.querySelectorAll('.cg-item')).map((t) => [
    t.textContent?.replace(/\u2060/g, '').replace(/,$/, ''),
    t.querySelector('[data-sign]')?.getAttribute('data-sign') ?? null,
  ]);

describe('DigestChips: знак у первого чипа серии', () => {
  it('серия одного знака — знак у первого, новая серия — снова со знаком; порядок прежний', () => {
    const items: DigestItem[] = [
      { text: 'Эмоциональная депривация', sign: 'sticks' },
      { text: 'Покинутость', sign: 'sticks' },
      { text: 'Дефективность', sign: 'sticks' },
      { text: 'Неуспешность', sign: 'leaf' },
      { text: 'Недоверие', sign: 'sticks' },
    ] as DigestItem[];
    const { container } = render(withPaper(<DigestChips items={items} />));
    expect(tags(container)).toEqual([
      ['Эмоциональная депривация', 'sticks'],
      ['Покинутость', null],
      ['Дефективность', null],
      ['Неуспешность', 'leaf'],
      ['Недоверие', 'sticks'],
    ]);
  });

  it('подпись и стрелка серию рвут: после них знак ставится заново; чипы без знака серию не образуют', () => {
    const items: DigestItem[] = [
      { text: '✗ блокированы:', plain: 'caption' },
      { text: 'Привязанность', sign: 'leaf' },
      { text: '✓ есть опора:', plain: 'caption' },
      { text: 'Привязанность', sign: 'leaf' },
      { text: '→', plain: 'arrow' },
      { text: 'Без знака' },
      { text: 'Тоже без знака' },
    ] as DigestItem[];
    const { container } = render(withPaper(<DigestChips items={items} />));
    // группа «есть опора» — с новой строки, перед первой подписью переноса нет
    const line = container.querySelector('.cg-line')!;
    expect(line.querySelectorAll(':scope > br')).toHaveLength(1);
    expect(
      line.querySelector(':scope > br')!.nextElementSibling!.textContent,
    ).toContain('есть опора');
    expect(tags(container)).toEqual([
      ['Привязанность', 'leaf'],
      ['Привязанность', 'leaf'],
      ['Без знака', null],
      ['Тоже без знака', null],
    ]);
  });
});

describe('DigestChips: ссылки в справочник', () => {
  const items = [
    { text: 'Неуспешность', ref: { kind: 'schema', id: 'failure' } },
    { text: 'без записи' },
  ] as DigestItem[];

  it('с onOpen сущность со ссылкой — кнопка, тап отдаёт её ref; без ссылки — просто текст', () => {
    const onOpen = vi.fn();
    render(withPaper(<DigestChips items={items} onOpen={onOpen} />));
    expect(screen.queryByRole('button', { name: /без записи/ })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /Неуспешность/ }));
    expect(onOpen).toHaveBeenCalledWith({ kind: 'schema', id: 'failure' });
  });

  it('ссылка — настоящий <button type=button>; запятая внутри неё, но вне имени кнопки', () => {
    const two = [
      { text: 'Неуспешность', ref: { kind: 'schema', id: 'failure' } },
      { text: 'Недоверие', ref: { kind: 'schema', id: 'mistrust' } },
    ] as DigestItem[];
    render(withPaper(<DigestChips items={two} onOpen={vi.fn()} />));
    const first = screen.getAllByRole('button')[0];
    expect(first.tagName).toBe('BUTTON');
    expect(first.getAttribute('type')).toBe('button');
    const sep = first.querySelector('.cg-sep');
    expect(sep?.textContent).toBe(',');
    expect(sep?.getAttribute('aria-hidden')).toBe('true');
    expect(screen.getByRole('button', { name: 'Неуспешность' })).toBe(first);
  });

  it('без onOpen кнопок нет', () => {
    render(withPaper(<DigestChips items={items} />));
    expect(screen.queryAllByRole('button')).toHaveLength(0);
  });
});
