// @vitest-environment jsdom
// Шапка «Клиенты»: «6 в работе · 3 встречи сегодня», нулевые не пишутся; компактная акцентная «+ Новый»,
// при открытой форме её нет (у формы своя главная «Создать»).
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ClientListHero } from './ClientListHero';

const counts = (total: number, sessions = 0) => ({ total, sessions });

describe('ClientListHero', () => {
  it('без клиентов счёта нет; ноль встреч не пишется; «встреча/встречи» по числу', () => {
    const { rerender, container } = render(<ClientListHero counts={counts(0)} formVisible={false} onToggle={() => {}} />);
    expect(container.querySelector('.ds-page-head .ds-eyebrow')?.textContent).toBe('Практика');
    rerender(<ClientListHero counts={counts(4)} formVisible={false} onToggle={() => {}} />);
    expect(container.querySelector('.ds-page-head .ds-eyebrow')?.textContent).toBe('4 в работе');
    rerender(<ClientListHero counts={counts(6, 3)} formVisible={false} onToggle={() => {}} />);
    expect(container.querySelector('.ds-page-head .ds-eyebrow')?.textContent).toBe('6 в работе\u00a0· 3 встречи сегодня');
  });
  it('кнопка зовёт onToggle; при открытой форме её нет — закрывает «Отмена» формы', () => {
    const onToggle = vi.fn();
    const { rerender } = render(<ClientListHero counts={counts(1)} formVisible={false} onToggle={onToggle} />);
    expect(screen.getByRole('button', { name: /Новый клиент/ }).closest('.ds-page-head-row--inline')).toBeTruthy(); // в строке имени и на телефоне
    fireEvent.click(screen.getByRole('button', { name: /Новый клиент/ }));
    expect(onToggle).toHaveBeenCalledTimes(1);
    rerender(<ClientListHero counts={counts(1)} formVisible onToggle={onToggle} />);
    expect(screen.queryByRole('button', { name: /Новый клиент/ })).toBeNull();
  });
});
