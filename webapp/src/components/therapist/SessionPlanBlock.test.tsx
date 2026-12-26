// @vitest-environment jsdom
// «Что сделали» в новой заметке: дела листа сессии, отметка до сохранения — только в черновике, добор после.
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { useEffect, useRef } from 'react';
import { useNoteComposer } from '../../../../shared/src/therapy/useNoteComposer';
import type { PlanItem } from '../../../../shared/src/therapy/plan/planItem';

const h = vi.hoisted(() => ({
  getTherapyPlan: vi.fn(), getTherapyPath: vi.fn(), updatePlanItem: vi.fn(), createPlanItems: vi.fn(),
  listCustomModes: vi.fn(async () => []), getTherapistNote: vi.fn(), trackEvent: vi.fn(), report: vi.fn(),
}));
vi.mock('../../api', async (orig) => ({ ...(await orig<typeof import('../../api')>()), api: h, reportClientError: h.report }));

import { ClientSessionsTab } from './ClientSessionsTab';
import { makeClient, makeClientDetail } from './clientDetail.test-helpers';

const item = (id: number, over: Partial<PlanItem> = {}): PlanItem => ({
  id, rubric: 'session', text: `дело ${id}`, status: 'active', position: id, sourceAddress: null,
  source: null, taskId: null, phaseId: null, createdAt: '', updatedAt: new Date().toISOString(), ...over,
});
const phase = { id: 5, position: 0, name: 'Оценка', goal: null, weeks: 4, templatePhaseId: null, startedAt: '2026-01-01', endedAt: null, criteriaDone: [], note: null };
const path = { id: 1, templateId: null, startDate: '2026-01-01', createdAt: '2026-01-01T00:00:00Z', phases: [phase] };

const create = vi.fn(async (_c: string, date: string, text: string) => ({ id: 9, date, text, createdAt: new Date().toISOString() }));
function Tab() {
  const ref = useRef<string | null>('aaaaaaah');
  const notes = useNoteComposer(ref, { create, remove: vi.fn() });
  const { resetNotes } = notes;
  useEffect(() => { resetNotes(); }, []); // eslint-disable-line react-hooks/exhaustive-deps -- открытие карточки
  return <ClientSessionsTab detail={makeClientDetail({ ...notes, notes: notes.notesPage.notes, selectedClient: makeClient({ urlCode: 'aaaaaaah' }) })} />;
}
const open = () => render(<MemoryRouter><Tab /></MemoryRouter>);
const row = (name: string) => screen.findByRole('button', { name });
const pressed = (name: string) => screen.getByRole('button', { name }).getAttribute('aria-pressed');
const saveButton = () => screen.getByRole<HTMLButtonElement>('button', { name: 'Сохранить' });
const save = () => act(async () => { fireEvent.click(saveButton()); });

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  h.getTherapyPath.mockResolvedValue({ path: null });
  h.getTherapyPlan.mockResolvedValue([item(1), item(2)]);
  h.updatePlanItem.mockImplementation(async (id: number) => item(id));
  h.createPlanItems.mockResolvedValue({ items: [] });
});

describe('«Что сделали»', () => {
  it('показаны дела сессии и только они', async () => {
    h.getTherapyPlan.mockResolvedValue([item(1), item(2, { status: 'planned' }), item(3, { status: 'done', updatedAt: '2020-01-01T00:00:00Z' })]);
    open();
    await row('дело 1');
    const list = screen.getByRole('group', { name: 'Что сделали' });
    expect(within(list).getAllByRole('button').map((b) => b.textContent)).toEqual(['дело 1']);
  });

  it('дел нет — ни подписи, ни строки про неотмеченное', async () => {
    h.getTherapyPlan.mockResolvedValue([]);
    const { container } = open();
    await waitFor(() => expect(container.querySelector('.skel')).toBeNull());
    expect(screen.queryByText('Что сделали')).toBeNull();
    expect(screen.queryByText(/Неотмеченное/)).toBeNull();
  });

  it('отметка не шлёт запрос, включает «Сохранить» без текста и уходит в donePlanItemIds', async () => {
    open();
    fireEvent.click(await row('дело 2'));
    expect(pressed('дело 2')).toBe('true');
    expect(h.updatePlanItem).not.toHaveBeenCalled();
    expect(saveButton().disabled).toBe(false);
    await save();
    expect(create).toHaveBeenCalledWith('aaaaaaah', expect.any(String), '', [], [2]);
  });

  it('сделанное на плане приходит отмеченным; снятие — сразу PATCH, сбой возвращает отметку', async () => {
    h.getTherapyPlan.mockResolvedValue([item(1, { status: 'done' })]);
    open();
    await row('дело 1');
    expect(pressed('дело 1')).toBe('true');
    h.updatePlanItem.mockRejectedValueOnce(new Error('x'));
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'дело 1' })); });
    expect(h.updatePlanItem).toHaveBeenCalledWith(1, { status: 'active' });
    expect(pressed('дело 1')).toBe('true');
    expect(screen.getByRole('alert').textContent).toBe('Не удалось снять отметку');
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'дело 1' })); });
    expect(pressed('дело 1')).toBe('false');
    expect(saveButton().disabled).toBe(true);
  });

  it('черновик отметок переживает перемонтирование; пропавшее из списка не шлётся и кнопку не держит', async () => {
    const first = open();
    fireEvent.click(await row('дело 1'));
    first.unmount();
    const second = open();
    await row('дело 1');
    expect(pressed('дело 1')).toBe('true');
    second.unmount();
    h.getTherapyPlan.mockResolvedValue([item(2)]);
    open();
    await row('дело 2');
    expect(saveButton().disabled).toBe(true);
  });
});

describe('добор листа после заметки', () => {
  const mark = async () => {
    h.getTherapyPath.mockResolvedValue({ path });
    open();
    fireEvent.click(await row('дело 1'));
    h.getTherapyPlan.mockResolvedValue([item(1, { status: 'done' }), item(2), item(3, { status: 'planned', phaseId: 5 }), item(4, { status: 'planned', phaseId: 5 })]);
  };

  it('после сохранения видно «Заметка сохранена», новый ввод строку гасит', async () => {
    open();
    fireEvent.click(await row('дело 1'));
    expect(screen.queryByText('✓ Заметка сохранена')).toBeNull();
    await save();
    expect((await screen.findByText('✓ Заметка сохранена')).getAttribute('role')).toBe('status');
    fireEvent.change(screen.getByRole('textbox', { name: 'Заметка о сессии' }), { target: { value: 'ещё' } });
    expect(screen.queryByText('✓ Заметка сохранена')).toBeNull();
  });

  it('сделанное на плане само заметку не создаёт: «Сохранить» ждёт новой отметки или текста', async () => {
    h.getTherapyPlan.mockResolvedValue([item(1, { status: 'done' }), item(2)]);
    open();
    await row('дело 1');
    expect(pressed('дело 1')).toBe('true');
    expect(saveButton().disabled).toBe(true);
    fireEvent.click(await row('дело 2'));
    await save();
    expect(new Set(create.mock.calls[0].at(-1) as unknown as number[])).toEqual(new Set([1, 2]));
    const done = h.trackEvent.mock.calls.filter(([, meta]) => meta?.status === 'done');
    expect(done).toHaveLength(1); // событие — только о новой отметке
  });

  it('список не загрузился — отметки черновика уходят как есть', async () => {
    const first = open();
    fireEvent.click(await row('дело 1'));
    first.unmount();
    h.getTherapyPlan.mockRejectedValue(new Error('сеть'));
    open();
    await waitFor(() => expect(saveButton().disabled).toBe(false));
    await save();
    expect(create.mock.calls[0].at(-1)).toEqual([1]);
  });

  it('сбой сохранения не говорит «сохранена»', async () => {
    create.mockRejectedValueOnce(new Error('сеть'));
    open();
    fireEvent.click(await row('дело 1'));
    await save();
    expect(await screen.findByText('Не удалось сохранить заметку')).toBeTruthy();
    expect(screen.queryByText('✓ Заметка сохранена')).toBeNull();
  });

  it('берёт намеченное фазы до двух открытых дел и перечитывает список', async () => {
    await mark();
    await save();
    await waitFor(() => expect(h.updatePlanItem).toHaveBeenCalledWith(3, { status: 'active' }), { timeout: 8000 }); // тексты справочника грузятся впервые
    expect(h.updatePlanItem).toHaveBeenCalledTimes(1);
    await row('дело 2');
  });

  it('без пути ничего не добирает', async () => {
    await mark();
    h.getTherapyPath.mockResolvedValue({ path: null });
    await save();
    await waitFor(() => expect(h.getTherapyPlan.mock.calls.length).toBeGreaterThan(2)); // добор прочитал план и список перечитан
    expect(h.updatePlanItem).not.toHaveBeenCalled();
  });

  it('сбой добора не ломает сохранение и уходит отчётом', async () => {
    await mark();
    h.updatePlanItem.mockRejectedValue(new Error('x'));
    await save();
    await waitFor(() => expect(h.report).toHaveBeenCalledWith(expect.objectContaining({ message: 'session sheet top up failed' })), { timeout: 8000 });
    expect(screen.queryByText('Не удалось сохранить заметку')).toBeNull();
    expect(screen.getByText('Сессия 2', { exact: false })).toBeTruthy();
  });
});
