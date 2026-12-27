// @vitest-environment jsdom
// Очистка поля и удаление карточки (правило №31): стёртое поле уходит в
// clearFields, а удаление идёт через подтверждение.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { CardQuestions } from './CardQuestions';
import type { Q } from '../flashcardQuestions';

const questions: Q[] = [
  { key: 'triggers', label: 'Что запускает', hint: '', placeholder: '' },
  { key: 'thoughts', label: 'Что думаешь', hint: '', placeholder: '' },
] as Q[];

afterEach(() => { cleanup(); localStorage.clear(); });

function mount(props: Partial<React.ComponentProps<typeof CardQuestions>> = {}) {
  const onSave = vi.fn().mockResolvedValue(undefined);
  const onDelete = vi.fn().mockResolvedValue(undefined);
  const onDeleted = vi.fn();
  render(
    <MemoryRouter>
      <CardQuestions kind="schema" id="s1" questions={questions} hue={200} sign="layers" step={1} onStep={vi.fn()}
        initial={{ triggers: 'критика', thoughts: 'я плохой' }}
        onSave={onSave} onSaved={vi.fn()} onDelete={onDelete} onDeleted={onDeleted} {...props} />
    </MemoryRouter>,
  );
  return { onSave, onDelete, onDeleted };
}

describe('CardQuestions — очистка и удаление', () => {
  it('стёртое поле уходит в clearFields; нетронутое — нет', async () => {
    const { onSave } = mount();
    fireEvent.change(screen.getByRole('textbox'), { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: /Сохранить карточку/ }));
    await waitFor(() => expect(onSave).toHaveBeenCalled());
    expect(onSave.mock.calls[0][1]).toEqual(['thoughts']);
  });

  it('удаление — только после подтверждения', async () => {
    const { onDelete, onDeleted } = mount();
    fireEvent.click(screen.getByRole('button', { name: 'Удалить карточку' }));
    expect(onDelete).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Удалить' }));
    await waitFor(() => expect(onDeleted).toHaveBeenCalled());
    expect(onDelete).toHaveBeenCalledTimes(1);
  });

  it('у несохранённой карточки кнопки удаления нет', () => {
    mount({ initial: undefined });
    expect(screen.queryByRole('button', { name: 'Удалить карточку' })).toBeNull();
  });
});
