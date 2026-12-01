// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, within, cleanup } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { RemoveFormerTask } from './RemoveFormerTask';

afterEach(cleanup);

const hook = vi.hoisted(() => ({ value: { ids: new Set<number>(), remove: async (_id: number): Promise<unknown> => undefined } }));
vi.mock('./useFormerTasks', () => ({ useFormerTasks: () => hook.value }));

const mount = (ids: number[], remove: (id: number) => Promise<unknown>) => {
  hook.value = { ids: new Set(ids), remove };
  return render(<MemoryRouter><RemoveFormerTask id={7} /></MemoryRouter>);
};

describe('RemoveFormerTask', () => {
  it('у задания живого терапевта и своей цели кнопки нет', () => {
    const { container } = mount([8], vi.fn());
    expect(container.innerHTML).toBe('');
  });

  it('«Убрать» спрашивает подтверждение и только потом стирает', async () => {
    const remove = vi.fn().mockResolvedValue(undefined);
    mount([7], remove);
    fireEvent.click(screen.getByRole('button', { name: 'Убрать' }));
    expect(remove).not.toHaveBeenCalled();
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Убрать' }));
    await waitFor(() => expect(remove).toHaveBeenCalledWith(7));
  });

  it('сбой стирания оставляет окно с сообщением', async () => {
    mount([7], vi.fn().mockRejectedValue(new Error('x')));
    fireEvent.click(screen.getByRole('button', { name: 'Убрать' }));
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Убрать' }));
    expect(await screen.findByText('Не получилось убрать.')).toBeTruthy();
  });
});
