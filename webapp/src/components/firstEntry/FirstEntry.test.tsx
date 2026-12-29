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
import { api, reportClientError } from '../../api';
import { EntryHost } from '../appShell/EntryFlows.test-helpers';

const m = api as unknown as Record<string, ReturnType<typeof vi.fn>>;

function Harness({ onDone }: { onDone: (done: boolean) => void }) {
  const [form, setForm] = useState<AddressForm>('ty');
  const ov = { setTrackerNeedId: vi.fn(), setShowTrackerOverlay: vi.fn(), openSchema: vi.fn() };
  return (
    <AddressFormContext.Provider value={{ form, setForm }}>
      <EntryHost ov={ov as never} onDone={onDone} />
    </AddressFormContext.Provider>
  );
}
const setup = () => {
  const onDone = vi.fn();
  render(<MemoryRouter initialEntries={['/today']}><Harness onDone={onDone} /></MemoryRouter>);
  return onDone;
};
// Окно согласий встаёт сразу; путь и «ты/вы» — когда дойдут ответы, поэтому даём им дойти.
const startButton = async () => {
  await screen.findByRole('button', { name: 'Начать' });
  await act(() => new Promise<void>((r) => { setTimeout(r, 0); }));
  return screen.getByRole('button', { name: 'Начать' }) as HTMLButtonElement;
};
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
    fireEvent.click(screen.getByRole('button', { name: 'на вы' }));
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
    const start = await startButton();
    fireEvent.click(screen.getByRole('button', { name: 'на ты' }));
    fireEvent.click(start);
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

describe('первый вход: замок кабинета, форма, повторы', () => {
  const never = () => new Promise<never>(() => {});

  it('согласие нужно — окно встаёт сразу, не дожидаясь данных пути', async () => {
    m.getSettings.mockReturnValue(never());
    m.getProfile.mockReturnValue(never());
    m.getJourney.mockReturnValue(never());
    setup();
    expect((await startButton()).disabled).toBe(true);
    expect(screen.getAllByRole('checkbox')).toHaveLength(2);
    expect(screen.queryByText(PATH_STEP_NAMES[0])).toBeNull();
  });

  it('пришёл по коду терапевта: согласие код не теряет — сразу после «Начать» вопрос о доступе', async () => {
    startParam = 'therapy_ABC';
    setup();
    const start = await startButton();
    expect(m.previewTherapyInvite).not.toHaveBeenCalled();
    tickBoth();
    fireEvent.click(start);
    await waitFor(() => expect(m.previewTherapyInvite).toHaveBeenCalledWith('ABC'));
    expect(screen.queryByRole('button', { name: 'Начать' })).toBeNull();
    expect(m.acceptDisclaimer).toHaveBeenCalledTimes(1);
  });

  it('данные пути дошли позже — отметки галочек на месте', async () => {
    let arrive: (v: { items: never[] }) => void = () => {};
    m.getJourney.mockReturnValue(new Promise((r) => { arrive = r; }));
    setup();
    await startButton();
    tickBoth();
    await act(async () => { arrive({ items: [] }); });
    expect(await screen.findByText(PATH_STEP_NAMES[0])).toBeTruthy();
    expect((screen.getAllByRole('checkbox') as HTMLInputElement[]).every((c) => c.checked)).toBe(true);
  });

  it('ответ неожиданной формы: согласие всё равно спрошено, а без него очередь не виснет', async () => {
    m.getJourney.mockResolvedValue({});
    setup();
    await startButton();
    expect(screen.getAllByRole('checkbox')).toHaveLength(2);
    expect(screen.queryByText(PATH_STEP_NAMES[0])).toBeNull();
    cleanup();
    m.getDisclaimer.mockResolvedValue(accepted);
    const onDone = setup();
    await waitFor(() => expect(onDone).toHaveBeenCalledWith(true));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(reportClientError).toHaveBeenCalled();
  });

  it('Политика видна без раскрытия, «Что будет с данными» — над галочками', async () => {
    setup();
    await startButton();
    expect(screen.getByRole('link', { name: 'Политика конфиденциальности →' }).getAttribute('href')).toBe('/privacy');
    const fold = screen.getByRole('button', { name: /Что будет с данными/ });
    expect(fold.getAttribute('aria-expanded')).toBe('false');
    expect(fold.compareDocumentPosition(screen.getAllByRole('checkbox')[0]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('чипы не тронуты — форма не записывается, вопрос отложен', async () => {
    const onDone = setup();
    const start = await startButton();
    expect(screen.getByText('Поменять можно в любой момент в настройках.')).toBeTruthy();
    tickBoth();
    fireEvent.click(start);
    await waitFor(() => expect(onDone).toHaveBeenCalledWith(true));
    expect(m.updateSettings).not.toHaveBeenCalled();
    expect(localStorage.getItem('addr_form_asked')).toBeTruthy();
  });

  it('двойной тап «Начать» — одно согласие и одно сохранение', async () => {
    const onDone = setup();
    const start = await startButton();
    tickBoth();
    fireEvent.click(screen.getByRole('button', { name: 'на вы' }));
    await act(async () => { start.click(); start.click(); });
    await waitFor(() => expect(onDone).toHaveBeenCalledWith(true));
    expect(m.acceptDisclaimer).toHaveBeenCalledTimes(1);
    expect(m.updateSettings).toHaveBeenCalledTimes(1);
    expect(steps().filter((s) => s === 'done')).toHaveLength(1);
  });

  it.each([
    ['терапевт', () => m.getProfile.mockResolvedValue({ name: 'Анна', role: 'THERAPIST' })],
    ['клиент терапевта', () => m.getTherapyRelation.mockResolvedValue({ role: 'client', partnerName: 'Т' })],
  ])('%s без записей: на следующем запуске данные пути не запрашиваются', async (_who, arrange) => {
    arrange();
    m.getSettings.mockResolvedValue({ addressForm: 'ty' });
    const onDone = setup();
    const start = await startButton();
    tickBoth();
    expect(localStorage.getItem('why_seen_v1')).toBeNull(); // до согласия не пишем
    await waitFor(() => expect(m.getJourney).toHaveBeenCalled());
    await act(async () => {});
    fireEvent.click(start);
    await waitFor(() => expect(onDone).toHaveBeenCalledWith(true));
    cleanup();
    vi.clearAllMocks();
    m.getDisclaimer.mockResolvedValue(accepted);
    const again = setup();
    await waitFor(() => expect(again).toHaveBeenCalledWith(true));
    expect(m.getProfile).not.toHaveBeenCalled();
    expect(m.getJourney).not.toHaveBeenCalled();
    expect(m.getTherapyRelation).not.toHaveBeenCalled();
  });
});
