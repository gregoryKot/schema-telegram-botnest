// @vitest-environment jsdom
// Над пустым бланком своей строки нет: «⋯» уходит в ряд подвкладок.
import { describe, it, expect, afterEach } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { ConceptHeadRow } from './ConceptHeadRow';
import { CASE_ROW_END } from '../clientTabModel';

afterEach(() => { cleanup(); document.body.innerHTML = ''; });
const show = (bare: boolean) => render(
  <ConceptHeadRow bare={bare} actions={<button>⋯</button>}>{(inline) => <p>строка{inline}</p>}</ConceptHeadRow>,
);

describe('ConceptHeadRow', () => {
  it('бланк с содержимым без ряда подвкладок — «⋯» в своей строке', () => {
    show(false);
    expect(screen.getByRole('button').closest('p')).toBeTruthy();
  });
  it('бланк с содержимым — «⋯» там же, где у пустого: в ряду подвкладок', () => {
    const { container } = render(<>
      <div id={CASE_ROW_END} />
      <ConceptHeadRow bare={false} actions={<button>⋯</button>}>{(inline) => <p>строка{inline}</p>}</ConceptHeadRow>
    </>);
    expect(container.querySelector(`#${CASE_ROW_END} button`)).toBeTruthy();
    expect(screen.getAllByRole('button')).toHaveLength(1);
    expect(screen.getByText('строка')).toBeTruthy();
  });
  it('пустой бланк без ряда подвкладок — «⋯» на месте', () => {
    show(true);
    expect(screen.getAllByRole('button')).toHaveLength(1);
    expect(screen.queryByText('строка')).toBeNull();
  });
  it('пустой бланк — «⋯» уходит в ряд подвкладок, даже если ряд появился тем же коммитом', () => {
    const { container } = render(<>
      <div id={CASE_ROW_END} />
      <ConceptHeadRow bare actions={<button>⋯</button>}>{(inline) => <p>строка{inline}</p>}</ConceptHeadRow>
    </>);
    expect(container.querySelector(`#${CASE_ROW_END} button`)).toBeTruthy();
    expect(screen.getAllByRole('button')).toHaveLength(1);
  });
});
