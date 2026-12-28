// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { StyleBookSection } from './StyleBookSection';
import { book, colorText, inTheme, light, sentences } from './model';

describe('Вкладка «Стиль»', () => {
  it('значения приходят из CSS по именам Книги, а не пустыми', () => {
    for (const r of book.textRoles) expect(light(r.token)).toMatch(/^\d{3} [\d.]+rem (Onest|Geologica)$/);
    for (const c of book.colors) for (const t of c.tokens) expect(light(t)).not.toBe('—');
    for (const r of book.radii) expect(light(r.token)).toMatch(/px|%/);
  });

  it('тёмная колонка: своё значение или пометка, что его нет', () => {
    expect(inTheme('--bg', 'dark').own).toBe(true);
    expect(inTheme('--bg', 'dark').value).not.toBe(light('--bg'));
    expect(inTheme('--r-4', 'dark')).toEqual({ value: light('--r-4'), own: false });
    expect(colorText('x'.repeat(41))).toBe('смесь');
    expect(colorText('rgba(255,255,255,0.08)')).toBe('rgba(255, 255, 255, 0.08)');
  });

  it('состояния делятся по фразам', () => {
    expect(sentences('Д — действие. В — ввод, «…».')).toEqual(['Д — действие.', 'В — ввод, «…».']);
  });

  it('разделы переключаются и показывают записи Книги', () => {
    render(<StyleBookSection />);
    expect(screen.getByText('--type-page')).toBeTruthy();
    fireEvent.click(screen.getByRole('tab', { name: 'Цвета' }));
    expect(screen.getByText('--sos-bg')).toBeTruthy();
    fireEvent.click(screen.getByRole('tab', { name: 'Размеры' }));
    expect(screen.getByText('--r-24')).toBeTruthy();
    fireEvent.click(screen.getByRole('tab', { name: 'Элементы' }));
    expect(screen.getByText('Опасная красная')).toBeTruthy();
    const debt = book.elements.filter((e) => e.status === 'завести').length;
    const groups = screen.getAllByRole('region').map((r) => r.getAttribute('aria-label'));
    expect(groups).toEqual(['Завести', 'Есть']);
    expect(screen.getByText(`Завести · ${debt}`)).toBeTruthy();
  });
});
