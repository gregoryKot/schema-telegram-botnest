// @vitest-environment jsdom
// Первый вход одним экраном: кому путь, кому только согласия, кому ничего. Проверяется через
// EntryFlows — шов «решение (useFirstEntry) → экран → запись согласия и формы».
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { useState } from 'react';
import { CONSENT_VERSION } from '../../../../shared/src/onboarding/consents';
import { PATH_STEP_NAMES } from '../../../../shared/src/path/pathStep';
import { AddressFormContext, type AddressForm } from '../../utils/addressForm';

let startParam: string | null = null;
vi.mock('../../../../shared/src/host', () => ({ getHost: () => ({ startParam: () => startParam }) }));
vi.mock('../../api', () => ({
  api: {
    getDisclaimer: vi.fn(), acceptDisclaimer: vi.fn(), trackEvent: vi.fn(), getProfile: vi.fn(), getJourney: vi.fn(),
    getTherapyRelation: vi.fn(), previewTherapyInvite: vi.fn(), getSettings: vi.fn(), updateSettings: vi.fn(),
  },
  reportClientError: vi.fn(),
}));
import { api } from '../../api';
import { EntryFlows } from '../appShell/EntryFlows';

const m = api as unknown as Record<string, ReturnType<typeof vi.fn>>;

function Harness({ onDone }: { onDone: (done: boolean) => void }) {
  const [form, setForm] = useState<AddressForm>('ty');
  const ov = { setTrackerNeedId: vi.fn(), setShowTrackerOverlay: vi.fn(), openSchema: vi.fn() };
  return (
    <AddressFormContext.Provider value={{ form, setForm }}>
      <EntryFlows ov={ov as never} onDone={onDone} />
    </AddressFormContext.Provider>
  );
}
const setup = () => {
  const onDone = vi.fn();
  render(<MemoryRouter initialEntries={['/today']}><Harness onDone={onDone} /></MemoryRouter>);
  return onDone;
};
const startButton = async () => (await screen.findByRole('button', { name: 'Начать' })) as HTMLButtonElement;
const tickBoth = () => screen.getAllByRole('checkbox').forEach((c) => fireEvent.click(c));
const steps = () => m.trackEvent.mock.calls.filter((c) => c[0] === 'onboarding_step').map((c) => c[1].step);
const accepted = { accepted: true, version: CONSENT_VERSION };
const notAccepted = { accepted: false, version: null };

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  sessionStorage.clear();
  startParam = null;
  m.getDisclaimer.mockResolvedValue(notAccepted);
  m.acceptDisclaimer.mockResolvedValue(undefined);
  m.getSettings.mockResolvedValue({ addressForm: null });
  m.updateSettings.mockResolvedValue({});
  m.getProfile.mockResolvedValue({ name: 'Марина Ивановна', role: 'CLIENT' });
  m.getJourney.mockResolvedValue({ items: [] });
  m.getTherapyRelation.mockResolvedValue(null);
  m.previewTherapyInvite.mockResolvedValue({ therapistName: 'Анна' });
});
afterEach(cleanup);

describe('первый вход: новичок', () => {
  it('один экран с путём; галочки пустые, «Начать» ждёт обе; после — согласие, «вы», отметка и события', async () => {
    const onDone = setup();
    const start = await startButton();
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Привет, Марина');
    for (const name of PATH_STEP_NAMES) expect(screen.getByText(name)).toBeTruthy();
    expect(screen.getAllByRole('dialog')).toHaveLength(1);
    const boxes = screen.getAllByRole('checkbox') as HTMLInputElement[];
    expect(boxes.map((b) => b.checked)).toEqual([false, false]);
    fireEvent.click(boxes[0]);
    expect(start.disabled).toBe(true);
    fireEvent.click(boxes[1]);
    fireEvent.click(screen.getByRole('button', { name: 'на вы' }));
    expect(m.acceptDisclaimer).not.toHaveBeenCalled();
    fireEvent.click(start);
    await waitFor(() => expect(onDone).toHaveBeenCalledWith(true));
    expect(m.acceptDisclaimer).toHaveBeenCalledWith(CONSENT_VERSION);
    expect(m.updateSettings).toHaveBeenCalledWith({ addressForm: 'vy' });
    expect(localStorage.getItem('why_seen_v1')).toBe('1');
    expect(steps()).toEqual(['first_screen', 'first_form', 'done']);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('согласие уже дано на входе сайта — без галочек, «Начать» сразу активна', async () => {
    m.getDisclaimer.mockResolvedValue(accepted);
    setup();
    expect((await startButton()).disabled).toBe(false);
    expect(screen.queryByRole('checkbox')).toBeNull();
    expect(screen.getByText(PATH_STEP_NAMES[0])).toBeTruthy();
  });

  it('форму уже выбрал в боте — переключателя нет, путь показан один раз', async () => {
    m.getDisclaimer.mockResolvedValue(accepted);
    m.getSettings.mockResolvedValue({ addressForm: 'vy' });
    const onDone = setup();
    fireEvent.click(await startButton());
    expect(screen.queryByRole('button', { name: 'на вы' })).toBeNull();
    await waitFor(() => expect(onDone).toHaveBeenCalledWith(true));
    expect(m.updateSettings).not.toHaveBeenCalled();
    cleanup();
    const again = setup();
    await waitFor(() => expect(again).toHaveBeenCalledWith(true));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('без имени — «Привет»', async () => {
    m.getProfile.mockResolvedValue({ name: null, role: 'CLIENT' });
    setup();
    await startButton();
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Привет');
  });

  it('сервер не записал согласие — экран остаётся с ошибкой, очередь стоит', async () => {
    m.acceptDisclaimer.mockRejectedValue(new Error('offline'));
    const onDone = setup();
    const start = await startButton();
    tickBoth();
    fireEvent.click(start);
    expect(await screen.findByText('Не получилось сохранить согласие.')).toBeTruthy();
    expect(onDone).not.toHaveBeenCalledWith(true);
    expect(m.updateSettings).not.toHaveBeenCalled();
    expect(steps()).not.toContain('done');
  });

  it('форма не сохранилась — ошибка и «Позже», согласие повторно не пишется', async () => {
    m.updateSettings.mockRejectedValue(new Error('offline'));
    const onDone = setup();
    const start = await startButton();
    tickBoth();
    fireEvent.click(start);
    await screen.findByText('Не удалось сохранить выбор.');
    fireEvent.click(start);
    await act(async () => {});
    expect(m.acceptDisclaimer).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByText('Позже'));
    await waitFor(() => expect(onDone).toHaveBeenCalledWith(true));
  });
});

describe('первый вход: остальные — без пути, но согласия и «ты/вы» на месте', () => {
  it.each([
    ['терапевт', () => m.getProfile.mockResolvedValue({ name: 'Анна', role: 'THERAPIST' })],
    ['клиент с подключённым терапевтом', () => m.getTherapyRelation.mockResolvedValue({ role: 'client', partnerName: 'Т' })],
    ['приглашённый терапевтом по ссылке', () => { startParam = 'therapy_ABC'; }],
    ['человек с записями', () => m.getJourney.mockResolvedValue({ items: [{}] })],
    ['записи не загрузились', () => m.getJourney.mockRejectedValue(new Error('offline'))],
  ])('%s', async (_who, arrange) => {
    arrange();
    setup();
    await startButton();
    expect(screen.queryByText(PATH_STEP_NAMES[0])).toBeNull();
    expect(screen.getAllByRole('checkbox')).toHaveLength(2);
    expect(screen.getByRole('button', { name: 'на ты' })).toBeTruthy();
  });

  it('настройки не загрузились — согласия всё равно спрошены, вопроса о форме нет', async () => {
    m.getSettings.mockRejectedValue(new Error('offline'));
    setup();
    await startButton();
    expect(screen.getAllByRole('checkbox')).toHaveLength(2);
    expect(screen.queryByRole('button', { name: 'на ты' })).toBeNull();
  });

  it('старая редакция согласия — пояснение с телефонами помощи и обе галочки заново', async () => {
    m.getDisclaimer.mockResolvedValue({ accepted: true, version: '2000-01-01' });
    m.getSettings.mockResolvedValue({ addressForm: 'ty' });
    m.getJourney.mockResolvedValue({ items: [{}] });
    setup();
    expect((await startButton()).disabled).toBe(true);
    expect(screen.getByText('8-800-100-49-94')).toBeTruthy();
    expect(screen.getByText('Удалить аккаунт')).toBeTruthy();
    expect(screen.getAllByRole('checkbox')).toHaveLength(2);
    expect(screen.queryByText(PATH_STEP_NAMES[0])).toBeNull();
    expect(steps()).toEqual([]);
  });

  it('старичок без выбранной формы — только «ты/вы», без галочек и без событий новичка', async () => {
    m.getDisclaimer.mockResolvedValue(accepted);
    m.getJourney.mockResolvedValue({ items: [{}] });
    const onDone = setup();
    fireEvent.click(await startButton());
    await waitFor(() => expect(onDone).toHaveBeenCalledWith(true));
    expect(m.updateSettings).toHaveBeenCalledWith({ addressForm: 'ty' });
    expect(steps()).toEqual([]);
  });

  it('всё уже решено — ничего не показывается и лишних запросов нет', async () => {
    localStorage.setItem('why_seen_v1', '1');
    m.getDisclaimer.mockResolvedValue(accepted);
    m.getSettings.mockResolvedValue({ addressForm: 'ty' });
    const onDone = setup();
    await waitFor(() => expect(onDone).toHaveBeenCalledWith(true));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(m.getJourney).not.toHaveBeenCalled();
    expect(m.getProfile).not.toHaveBeenCalled();
  });
});
