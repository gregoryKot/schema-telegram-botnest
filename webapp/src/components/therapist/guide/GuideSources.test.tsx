// @vitest-environment jsdom
// «Источники» внизу листа свёрнутой строкой с числом книг: расшифровка меток по полке книг (shared/.../guide/sources.ts).
import { describe, it, expect } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { GuideSources } from './GuideSources';
import { Cited } from './GuideText';
import { GUIDE_CITES_KEY } from './guideCites';

describe('GuideSources', () => {
  it('книга — названием с полки, авторы и главы тихой строкой; сырой строки меток и «бокс» нет', () => {
    render(<GuideSources text="[Кембридж, гл. 13, бокс 13.3], [Линехан, 1993]" />);
    expect(screen.queryByRole('listitem')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Источники · 2 книги' }));
    const items = screen.getAllByRole('listitem').map((li) => li.textContent);
    expect(items[0]).toMatch(/^The Cambridge Guide to Schema Therapy, 2023.* · гл\. 13$/);
    expect(items[1]).toBe('Линехан, 1993');
    expect(document.body.textContent).not.toMatch(/бокс|\[/);
  });

  it('библиография вне скобок — строкой как есть', () => {
    render(<GuideSources text="Linehan M. DBT Skills, 2015, [Янг, гл. 1]" open />);
    expect(screen.getByText('Linehan M. DBT Skills, 2015')).toBeTruthy();
    expect(screen.getAllByRole('listitem')).toHaveLength(1);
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
