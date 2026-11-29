// @vitest-environment jsdom
// «Источники» внизу листа свёрнутой строкой с числом книг: расшифровка меток по полке книг (shared/.../guide/sources.ts).
import { describe, it, expect } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { GuideSources } from './GuideSources';
import { Cited } from './GuideText';
import { GUIDE_CITES_KEY } from './guideCites';

describe('GuideSources', () => {
  it('книга с автором и названием — строкой расшифровки, ссылки остаются', () => {
    render(<GuideSources text="[Кембридж, гл. 8], [Линехан, 1993]" />);
    expect(screen.queryByRole('listitem')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Источники · 1 книга' }));
    expect(screen.getByText('[Кембридж, гл. 8], [Линехан, 1993]')).toBeTruthy();
    expect(screen.getAllByRole('listitem').map((li) => li.textContent)).toEqual([
      expect.stringMatching(/^Кембридж — .*«The Cambridge Guide to Schema Therapy, 2023»$/),
    ]);
  });

  it('метки без расшифровки — общая подсказка вместо списка', () => {
    render(<GuideSources text="[Нет такой], [Линехан, 1993]" />);
    fireEvent.click(screen.getByRole('button', { name: 'Источники' }));
    expect(screen.queryByRole('listitem')).toBeNull();
    expect(screen.getByText('Метки книг в тексте — эти книги.')).toBeTruthy();
  });

  it('тумблер меток: выключен по умолчанию, тап включает метки в тексте листа и запоминается', () => {
    render(<><p><Cited text="Фраза [Янг, гл. 2]." /></p><GuideSources text="[Янг]" open /></>);
    const toggle = screen.getByRole('switch', { name: 'Метки книг в тексте' });
    expect(toggle.getAttribute('aria-checked')).toBe('false');
    expect(document.querySelector('.gd-cite')).toBeNull();
    fireEvent.click(toggle);
    expect(toggle.getAttribute('aria-checked')).toBe('true');
    expect(document.querySelector('.gd-cite')?.textContent).toBe('Янг, гл. 2');
    expect(localStorage.getItem(GUIDE_CITES_KEY)).toBe('1');
    fireEvent.click(toggle);
    expect(document.querySelector('.gd-cite')).toBeNull();
    expect(localStorage.getItem(GUIDE_CITES_KEY)).toBeNull();
  });

  it('пустые источники — блока нет', () => {
    const { container } = render(<GuideSources text="  " />);
    expect(container.innerHTML).toBe('');
  });
});
