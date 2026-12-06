// @vitest-environment jsdom
// Запись клиента — строка «бланка»: дата и знак, заголовок с началом текста, тип справа; тап раскрывает текст и поля.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import { NoteCard } from './NoteCard';
import type { NoteItem } from './notesModel';

afterEach(cleanup);

const item: NoteItem = {
  key: 'g-1', kind: 'gratitude', typeLabel: 'Дневник', title: 'Благодарность', date: '2026-10-02',
  excerpt: 'спасибо за день', fields: [], terms: [],
};

describe('NoteCard', () => {
  it('дата слева, под заголовком начало текста, тип — справа; клик по строке зовёт onToggle', () => {
    const onToggle = vi.fn();
    const { container } = render(<NoteCard item={item} expanded={false} onToggle={onToggle} />);
    expect(container.querySelector('.tcp-row-date')!.textContent).toMatch(/^2 окт/);
    expect(screen.getByText('спасибо за день').classList.contains('tcp-row-sub')).toBe(true);
    expect(container.querySelector('.tcp-row-r')!.textContent).toBe('Дневник');
    fireEvent.click(screen.getByText('Благодарность'));
    expect(onToggle).toHaveBeenCalledTimes(1);
  });

  it('раскрытая запись: полный текст и поля под строкой, начало текста в строке не дублируется', () => {
    const open: NoteItem = { ...item, fields: [{ label: 'Триггеры', val: 'шум' }] };
    const { container } = render(<NoteCard item={open} expanded onToggle={vi.fn()} />);
    expect(container.querySelector('.tcp-row-sub')).toBeNull();
    expect(container.querySelector('.tn-text')!.textContent).toBe('спасибо за день');
    expect(screen.getByText('Триггеры')).toBeTruthy();
    expect(container.querySelector('[aria-expanded="true"]')).not.toBeNull();
  });

  it('карточка схемы: справа «обновлена …», даты слева нет', () => {
    const card: NoteItem = { ...item, kind: 'schema', typeLabel: 'Схема-карточка', title: 'Покинутость', date: null, updatedAt: '2026-11-28T10:00:00.000Z', excerpt: '' };
    const { container } = render(<NoteCard item={card} expanded={false} onToggle={vi.fn()} />);
    expect(container.querySelector('.tcp-row-r')!.textContent).toMatch(/^обновлена 28 ноя/);
    expect(container.querySelector('.tcp-row-date')).toBeNull();
  });

  it('знак — по типу: благодарность, схема, режим — три разных', () => {
    const artOf = (kind: NoteItem['kind']) => {
      const { container } = render(<NoteCard item={{ ...item, kind }} expanded={false} onToggle={vi.fn()} />);
      const art = container.querySelector('.tcp-row-lead svg')!.outerHTML;
      cleanup();
      return art;
    };
    expect(new Set([artOf('gratitude'), artOf('schema'), artOf('mode')]).size).toBe(3);
  });
});
