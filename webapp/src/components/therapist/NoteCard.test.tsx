// @vitest-environment jsdom
// Карточка записи клиента (#906): на телефоне заголовок — своей строкой под
// чипом и датой, перенос по слову (break-word), а не в любом месте (anywhere):
// в одной строке с чипом и датой ему оставалось ~150px и «Благодарность»
// рвалась на «Благодарност/ь». CSS в jsdom не исполняется — сверяем строки
// therapist-notes.css (приём safeTop.test.ts) и классы разметки.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { NoteCard } from './NoteCard';
import type { NoteItem } from './notesModel';
import { PHONE_MEDIA } from '../../utils/phoneLayout';

afterEach(cleanup);

const item: NoteItem = {
  key: 'g-1', kind: 'gratitude', typeLabel: 'Дневник', title: 'Благодарность', date: '2026-10-02',
  excerpt: 'спасибо за день', fields: [],
};

describe('NoteCard', () => {
  it('тип капителью над заголовком, текст под ним, дата — справа; клик по записи зовёт onToggle', () => {
    const onToggle = vi.fn();
    render(<NoteCard item={item} expanded={false} onToggle={onToggle} />);
    const title = screen.getByText('Благодарность');
    expect(title.classList.contains('tb-note-title')).toBe(true);
    expect(title.previousElementSibling?.classList.contains('tb-note-type')).toBe(true);
    expect(title.nextElementSibling?.classList.contains('tb-note-text')).toBe(true);
    expect(title.parentElement?.nextElementSibling?.classList.contains('tb-note-date')).toBe(true);
    fireEvent.click(title);
    expect(onToggle).toHaveBeenCalledTimes(1);
  });

  it('карточка схемы — строкой свёртки: под заголовком тип и дата обновления, даты справа нет', () => {
    const card: NoteItem = { ...item, kind: 'schema', typeLabel: 'Схема-карточка', title: 'Покинутость', date: null, updatedAt: '2026-11-28T10:00:00.000Z', excerpt: '' };
    const { container } = render(<NoteCard item={card} expanded={false} onToggle={vi.fn()} />);
    expect(screen.getByText('Покинутость').nextElementSibling?.textContent).toMatch(/^Схема-карточка · обновлена 28 ноя/);
    expect(container.querySelector('.tb-note-date')).toBeNull();
  });

  it('therapist-notes.css: заголовок переносится по слову в своей колонке сетки (знак · заголовок · дата)', () => {
    const css = readFileSync(join(__dirname, '../../styles/therapist-notes.css'), 'utf8');
    expect(css.indexOf(`@media ${PHONE_MEDIA}`)).toBeGreaterThan(0);
    expect(css).toMatch(/\.tb-note-title \{[^}]*overflow-wrap: break-word/);
    expect(css).not.toMatch(/\.tb-note-title \{[^}]*anywhere/);
    expect(css).toMatch(/\.tb-note-head \{[^}]*grid-template-columns: 44px minmax\(0, 1fr\) auto/);
  });

  // b31: знак — по типу записи (noteLook), а не одни камешки у каждой карточки; r1 — без таблетки;
  // r2 — строка общего листа: своей бумаги и тени тоном типа нет (радуга теней подряд).
  it('знак — по типу (благодарность, схема, режим — три разных); у строки нет своего листа, оттенка и таблетки', () => {
    const artOf = (kind: NoteItem['kind']) => {
      const { container } = render(<NoteCard item={{ ...item, kind }} expanded={false} onToggle={vi.fn()} />);
      expect(container.querySelector('.pp-tag')).toBeNull();
      const row = container.querySelector<HTMLElement>('.tb-note')!;
      expect(row.classList.contains('pp-leaf')).toBe(false);
      expect(row.style.getPropertyValue('--h')).toBe('');
      const art = container.querySelector('.pp-row-art')!.innerHTML;
      cleanup();
      return art;
    };
    expect(new Set([artOf('gratitude'), artOf('schema'), artOf('mode')]).size).toBe(3);
  });
});
