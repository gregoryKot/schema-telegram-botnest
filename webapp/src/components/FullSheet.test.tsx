// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { FullSheet } from './FullSheet';

afterEach(cleanup);

const open = (onClose: () => void) => render(
  <MemoryRouter>
    <FullSheet label="Чтение" title="О схемах" onClose={onClose}>
      {(goBack) => <button type="button" onClick={() => goBack()}>Готово</button>}
    </FullSheet>
  </MemoryRouter>,
);

describe('FullSheet', () => {
  it('диалог с именем и общей шапкой', () => {
    open(vi.fn());
    expect(screen.getByRole('dialog', { name: 'Чтение' }).className).toBe('u-sheet full-sheet');
    expect(screen.getByRole('heading', { name: 'О схемах' })).toBeTruthy();
  });

  it.each(['Назад', 'Готово'])('«%s» закрывает лист через историю, один раз', async (name) => {
    const onClose = vi.fn();
    open(onClose);
    fireEvent.click(screen.getByRole('button', { name }));
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
  });
});
