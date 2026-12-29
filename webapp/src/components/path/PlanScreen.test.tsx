// @vitest-environment jsdom
// План на трудный день: сохранил → нашёл, правка, удаление, напоминания, кризисный текст и сбой загрузки.
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { render, screen, cleanup, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { PlanSheet } from './PlanScreen';
import { api } from '../../api';
import { describeCrisisField, CRISIS_PHRASE } from '../../test-support/crisisCardHarness';

const store = vi.hoisted(() => ({ plan: null as { phrase: string; actions: string[]; updatedAt: string } | null }));
vi.mock('../../api', () => ({
  api: {
    getHardDayPlan: vi.fn(), saveHardDayPlan: vi.fn(), deleteHardDayPlan: vi.fn(),
    getSettings: vi.fn(), updateSettings: vi.fn(), trackEvent: vi.fn().mockResolvedValue(undefined),
  },
  reportClientError: vi.fn(),
}));
vi.mock('../../hooks/useSelfMapData', () => ({
  useSelfMapData: () => ({
    focus: {
      supporter: { phrase: '«Сейчас одиноко. Это можно чувствовать.»', count: 6 },
      forward: { modeId: 'detached_self_soother', name: 'Отстранённый Самоутешитель', count: 5, kind: 'part' },
      needId: 'attachment',
    },
    failed: false,
  }),
}));
vi.mock('./NeedPersonLink', () => ({ NeedPersonLink: () => null }));
vi.mock('./PathHeader', () => ({ PathHeader: ({ onBack }: { onBack: () => void }) => <button onClick={onBack}>Назад</button> }));

const btn = (name: string | RegExp) => screen.getByRole('button', { name }) as HTMLButtonElement;
const events = () => vi.mocked(api.trackEvent).mock.calls.map((c) => (c[1] as { to?: string }).to);
const onClose = vi.fn();
const open = () => render(<MemoryRouter><PlanSheet onClose={onClose} /></MemoryRouter>);
const ready = () => screen.findByRole('button', { name: 'Сохранить план' });

beforeEach(() => {
  vi.clearAllMocks();
  store.plan = null;
  vi.mocked(api.getHardDayPlan).mockImplementation(async () => store.plan);
  vi.mocked(api.saveHardDayPlan).mockImplementation(async (b) => { store.plan = { ...b, updatedAt: '' }; return {} as never; });
  vi.mocked(api.deleteHardDayPlan).mockImplementation(async () => { store.plan = null; return {} as never; });
  vi.mocked(api.getSettings).mockResolvedValue({ notifyEnabled: true, notifyReminderEnabled: true, notifyChannel: 'telegram' } as never);
  vi.mocked(api.updateSettings).mockResolvedValue({} as never);
});
afterEach(cleanup);

describe('PlanSheet', () => {
  it('с терапевтом напоминания «дальше самостоятельно» не предлагаются', async () => {
    render(<MemoryRouter><PlanSheet onClose={onClose} withTherapist /></MemoryRouter>);
    await ready();
    expect(screen.queryByText(/Дальше самостоятельно/)).toBeNull();
    expect(api.getSettings).not.toHaveBeenCalled();
  });

  it('собирает из карты, сохраняет и при следующем открытии показывает сохранённое', async () => {
    open();
    await ready();
    expect(screen.getByText(/Сейчас одиноко/)).toBeTruthy();
    expect(screen.getByText('Самоутешитель: отвлекает от чувств')).toBeTruthy();
    expect(screen.getByText('Привязанности')).toBeTruthy();
    fireEvent.click(btn(/изменить/));
    fireEvent.change(screen.getByRole('textbox'), { target: { value: '  Можно не спешить  ' } });
    fireEvent.click(btn('Пройтись'));
    fireEvent.click(btn('Сохранить план'));
    await waitFor(() => expect(api.saveHardDayPlan).toHaveBeenCalledWith({ phrase: 'Можно не спешить', actions: ['walk'] }));
    expect(events()).toContain('plan_saved');
    cleanup();
    open();
    await ready();
    expect(screen.getByText(/«Можно не/)).toBeTruthy();
    expect(btn('Пройтись').getAttribute('aria-pressed')).toBe('true');
  });

  it('удалить план — после подтверждения, лист остаётся', async () => {
    store.plan = { phrase: 'Можно не спешить', actions: [], updatedAt: '' };
    open();
    await ready();
    fireEvent.click(btn('Удалить план'));
    fireEvent.click(btn('Удалить'));
    await waitFor(() => expect(api.deleteHardDayPlan).toHaveBeenCalled());
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Удалить план' })).toBeNull());
    expect(screen.getByText(/Сейчас одиноко/)).toBeTruthy();
  });

  it('напоминания выключаются и включаются обратно', async () => {
    open();
    fireEvent.click(await screen.findByRole('button', { name: /выключить напоминания/ }));
    await waitFor(() => expect(api.updateSettings).toHaveBeenCalledWith({ notifyEnabled: false }));
    fireEvent.click(await screen.findByRole('button', { name: 'Включить снова' }));
    await waitFor(() => expect(api.updateSettings).toHaveBeenLastCalledWith({ notifyEnabled: true, notifyReminderEnabled: true }));
  });

  it('напоминания и так выключены — ссылки нет', async () => {
    vi.mocked(api.getSettings).mockResolvedValue({ notifyEnabled: false, notifyReminderEnabled: true } as never);
    open();
    await ready();
    expect(screen.queryByRole('button', { name: /выключить напоминания/ })).toBeNull();
  });

  it('кризисная фраза не показывается опорой, лист остаётся с помощью', async () => {
    store.plan = { phrase: CRISIS_PHRASE, actions: [], updatedAt: '' };
    open();
    await ready();
    expect(screen.queryByText(new RegExp(CRISIS_PHRASE))).toBeNull();
    fireEvent.click(btn('Сохранить план'));
    expect(await screen.findByRole('button', { name: 'Готово' })).toBeTruthy();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('после кризисной фразы правка возвращает «Сохранить» и не теряется', async () => {
    store.plan = { phrase: CRISIS_PHRASE, actions: [], updatedAt: '' };
    open();
    await ready();
    fireEvent.click(btn('Сохранить план'));
    await screen.findByRole('button', { name: 'Готово' });
    fireEvent.click(btn('Подышать'));
    fireEvent.click(btn('Сохранить план'));
    await waitFor(() => expect(api.saveHardDayPlan).toHaveBeenLastCalledWith({ phrase: CRISIS_PHRASE, actions: ['breathe'] }));
    await screen.findByRole('button', { name: 'Готово' });
    fireEvent.click(btn(/изменить/));
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Можно не спешить' } });
    expect(btn('Сохранить план')).toBeTruthy();
  });

  it('пока сохраняется, поле и чипы заблокированы', async () => {
    vi.mocked(api.saveHardDayPlan).mockReturnValue(new Promise(() => {}));
    open();
    await ready();
    fireEvent.click(btn(/изменить/));
    fireEvent.click(btn('Сохранить план'));
    expect((screen.getByRole('textbox') as HTMLTextAreaElement).disabled).toBe(true);
    expect(btn('Пройтись').disabled).toBe(true);
  });

  it('план не загрузился — формы нет, чужой текст не затрётся', async () => {
    vi.mocked(api.getHardDayPlan).mockRejectedValue(new Error('net'));
    open();
    expect(await screen.findByText('Не удалось загрузить план')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Сохранить план' })).toBeNull();
  });

  it('сбой сохранения — строкой, лист остаётся', async () => {
    vi.mocked(api.saveHardDayPlan).mockRejectedValue(new Error('net'));
    open();
    await ready();
    fireEvent.click(btn('Сохранить план'));
    expect(await screen.findByText('Не удалось сохранить.')).toBeTruthy();
    expect(onClose).not.toHaveBeenCalled();
  });
});

describeCrisisField('webapp/src/components/path/PlanScreen.tsx', {
  open: async () => { open(); await ready(); fireEvent.click(btn(/изменить/)); },
  enter: (text) => fireEvent.change(screen.getByRole('textbox'), { target: { value: text } }),
});
