// @vitest-environment jsdom
// «Из плана: …» в записи сессии ведёт во вкладку «План работы»; без перехода — просто строка.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import { SessionNoteExtras } from './SessionNoteExtras';
import type { TherapistNote } from '../../api';

afterEach(cleanup);

const note = { id: 1, work: [], planItemIds: [1, 2, 9] } as unknown as TherapistNote;
const titles = new Map([[1, 'Письмо Критику'], [2, 'Дневник режимов']]);

describe('SessionNoteExtras: «Из плана»', () => {
  it('с onOpenPlan строка — кнопка: удалённые пункты пропущены, клик открывает план', () => {
    const onOpenPlan = vi.fn();
    render(<SessionNoteExtras note={note} planTitles={titles} onOpenPlan={onOpenPlan} />);
    const btn = screen.getByRole('button', { name: /План работы/ });
    expect(btn.textContent).toContain('Письмо Критику, Дневник режимов');
    fireEvent.click(btn);
    expect(onOpenPlan).toHaveBeenCalledTimes(1);
  });

  it('без onOpenPlan — обычная строка без кнопки', () => {
    render(<SessionNoteExtras note={note} planTitles={titles} />);
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.getByText(/Из плана: Письмо Критику/)).toBeTruthy();
  });

  it('все пункты удалены — строки нет', () => {
    render(<SessionNoteExtras note={note} planTitles={new Map()} onOpenPlan={vi.fn()} />);
    expect(screen.queryByText(/Из плана/)).toBeNull();
  });
});
