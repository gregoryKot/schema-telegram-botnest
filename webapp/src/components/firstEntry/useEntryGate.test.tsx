// @vitest-environment jsdom
// Медленный сервер и первый вход: до решения — силуэт, после открытия кабинета окно поверх начатого не встаёт
// (кроме обязательного согласия). Через EntryHost — тот же порядок, что в AppShell; сам AppShell — AppShell.entry.test.tsx.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { CONSENT_VERSION } from '../../../../shared/src/onboarding/consents';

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
import { EntryHost } from '../appShell/EntryFlows.test-helpers';
import { ENTRY_WAIT_MS } from './useEntryGate';

const m = api as unknown as Record<string, ReturnType<typeof vi.fn>>;
const accepted = { accepted: true, version: CONSENT_VERSION };
const notAccepted = { accepted: false, version: null };
const ov = { setTrackerNeedId: vi.fn(), setShowTrackerOverlay: vi.fn(), openSchema: vi.fn() } as never;

function later<T>() {
  let resolve!: (v: T) => void;
  let reject!: (e: Error) => void;
  const promise = new Promise<T>((ok, no) => { resolve = ok; reject = no; });
  return { promise, resolve, reject };
}
const flush = () => act(async () => { await vi.advanceTimersByTimeAsync(0); });
const wait = (ms: number) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });
const open = async (path = '/today') => {
  render(
    <MemoryRouter initialEntries={[path]}>
      <EntryHost ov={ov} onDone={vi.fn()}><input aria-label="Код от терапевта" /></EntryHost>
    </MemoryRouter>,
  );
  await flush();
};
const field = () => screen.queryByLabelText('Код от терапевта') as HTMLInputElement | null;
const windowOpen = () => screen.queryByRole('dialog') !== null;
const silhouette = () => screen.queryByTestId('silhouette') !== null;
const giveConsent = async () => {
  screen.getAllByRole('checkbox').forEach((c) => fireEvent.click(c));
  fireEvent.click(screen.getByRole('button', { name: 'Начать' }));
  await flush();
};
/** Прошлый заход всё решил: согласие подтверждено, путь пройден, форма выбрана. */
const returning = () => {
  localStorage.setItem('consent_version_ok', CONSENT_VERSION);
  localStorage.setItem('why_seen_v1', '1');
  localStorage.setItem('address_form_saved', '1');
};

beforeEach(() => {
  vi.useFakeTimers();
  vi.clearAllMocks();
  localStorage.clear();
  sessionStorage.clear();
  startParam = null;
  m.getDisclaimer.mockResolvedValue(accepted);
  m.acceptDisclaimer.mockResolvedValue(undefined);
  m.getSettings.mockResolvedValue({ addressForm: 'ty' });
  m.getProfile.mockResolvedValue({ name: 'Марина', role: 'CLIENT' });
  m.getJourney.mockResolvedValue({ items: [] });
  m.getTherapyRelation.mockResolvedValue(null);
  m.previewTherapyInvite.mockResolvedValue({ therapistName: 'Анна' });
});
afterEach(() => { cleanup(); vi.useRealTimers(); });

describe('решение ещё не пришло', () => {
  it('новичок: силуэт без кабинета, с ответом — сразу окно', async () => {
    const journey = later<{ items: unknown[] }>();
    m.getJourney.mockReturnValue(journey.promise);
    await open();
    expect([silhouette(), field(), windowOpen()]).toEqual([true, null, false]);
    await act(async () => journey.resolve({ items: [] }));
    expect([silhouette(), windowOpen()]).toEqual([false, true]);
  });

  it('человек с записями: силуэт, с ответом — сразу кабинет без окна', async () => {
    const journey = later<{ items: unknown[] }>();
    m.getJourney.mockReturnValue(journey.promise);
    await open();
    expect(field()).toBeNull();
    await act(async () => journey.resolve({ items: [{}] }));
    expect(field()).not.toBeNull();
    expect(windowOpen()).toBe(false);
  });
});

describe('сервер молчит или недоступен', () => {
  it('кабинет открылся по таймауту — поздний ответ окно пути поверх набранного не ставит', async () => {
    const journey = later<{ items: unknown[] }>();
    m.getJourney.mockReturnValue(journey.promise);
    await open();
    await wait(ENTRY_WAIT_MS - 1);
    expect(field()).toBeNull();
    await wait(1);
    fireEvent.change(field()!, { target: { value: 'ABC123' } });
    await act(async () => journey.resolve({ items: [] }));
    expect(windowOpen()).toBe(false);
    expect(field()!.value).toBe('ABC123');
    expect(localStorage.getItem('why_seen_v1')).toBeNull(); // путь покажем в другой заход
  });

  it('офлайн: все запросы отказали — кабинет сразу, окна нет', async () => {
    for (const k of ['getDisclaimer', 'getSettings', 'getProfile', 'getJourney', 'getTherapyRelation']) m[k].mockRejectedValue(new Error('offline'));
    await open();
    expect([silhouette(), windowOpen()]).toEqual([false, false]);
    expect(field()).not.toBeNull();
    expect(localStorage.getItem('consent_version_ok')).toBeNull(); // сбой — не согласие
  });

  it('проверка согласия отказала после таймаута — окно не появляется', async () => {
    const consent = later<typeof notAccepted>();
    m.getDisclaimer.mockReturnValue(consent.promise);
    await open();
    await wait(ENTRY_WAIT_MS);
    await act(async () => consent.reject(new Error('timeout')));
    expect(windowOpen()).toBe(false);
  });
});

describe('согласие главнее начатого действия', () => {
  it('ответ «согласия нет» пришёл поздно: только согласие, набранное на месте', async () => {
    const consent = later<typeof notAccepted>();
    m.getDisclaimer.mockReturnValue(consent.promise);
    await open();
    await wait(ENTRY_WAIT_MS);
    fireEvent.change(field()!, { target: { value: 'ABC123' } });
    await act(async () => consent.resolve(notAccepted));
    await flush();
    expect(windowOpen()).toBe(true);
    expect(screen.queryByText(/один путь из пяти шагов/)).toBeNull();
    expect((screen.getByRole('button', { name: 'Начать' }) as HTMLButtonElement).disabled).toBe(true);
    await giveConsent();
    expect(m.acceptDisclaimer).toHaveBeenCalledTimes(1);
    expect(windowOpen()).toBe(false);
    expect(field()!.value).toBe('ABC123');
  });

  it.each([
    ['адрес', '/today?startapp=therapy_ABC', null],
    ['Telegram и MAX', '/today', 'therapy_ABC'],
  ])('код терапевта (%s): путь не показан, после позднего согласия — вопрос о доступе', async (_from, path, param) => {
    startParam = param;
    const consent = later<typeof notAccepted>();
    m.getDisclaimer.mockReturnValue(consent.promise);
    await open(path);
    await wait(ENTRY_WAIT_MS);
    await act(async () => consent.resolve(notAccepted));
    await flush();
    expect(m.previewTherapyInvite).not.toHaveBeenCalled();
    await giveConsent();
    expect(m.previewTherapyInvite).toHaveBeenCalledWith('ABC');
  });

  it.each([
    ['адрес', '/today?startapp=therapy_ABC', null],
    ['хост', '/today', 'therapy_ABC'],
  ])('%s: вкладку закрыли на согласиях — приглашение ждёт следующего захода', async (_from, path, param) => {
    startParam = param;
    m.getDisclaimer.mockResolvedValue(notAccepted);
    await open(path);
    expect(m.previewTherapyInvite).not.toHaveBeenCalled();
    cleanup();
    sessionStorage.clear();
    startParam = null;
    m.getDisclaimer.mockResolvedValue(accepted);
    await open();
    expect(m.previewTherapyInvite).toHaveBeenCalledWith('ABC');
  });

  it('отметка устарела (согласие отозвано): вопрос о доступе — только после окна согласия', async () => {
    returning();
    const consent = later<typeof notAccepted>();
    m.getDisclaimer.mockReturnValue(consent.promise);
    await open('/today?startapp=therapy_ABC');
    expect(field()).not.toBeNull(); // кабинет открыт сразу
    expect(m.previewTherapyInvite).not.toHaveBeenCalled();
    await act(async () => consent.resolve(notAccepted));
    await flush();
    expect(screen.getByRole('button', { name: 'Начать' })).toBeTruthy();
    expect(m.previewTherapyInvite).not.toHaveBeenCalled();
    await giveConsent();
    expect(m.previewTherapyInvite).toHaveBeenCalledWith('ABC');
  });

  it('проверка согласия отказала у вернувшегося — ссылка всё равно срабатывает', async () => {
    returning();
    m.getDisclaimer.mockRejectedValue(new Error('offline'));
    await open('/today?startapp=therapy_ABC');
    expect(m.previewTherapyInvite).toHaveBeenCalledWith('ABC');
  });

  it('код терапевта в адресе, согласие уже дано: путь новичка не показан', async () => {
    await open('/today?startapp=therapy_ABC');
    expect(screen.queryByText(/один путь из пяти шагов/)).toBeNull();
    expect(m.previewTherapyInvite).toHaveBeenCalledWith('ABC');
  });
});

describe('вернувшийся', () => {
  it('решено в прошлый заход — кабинет сразу, сервер ещё не ответил', async () => {
    returning();
    m.getDisclaimer.mockReturnValue(later().promise);
    m.getSettings.mockReturnValue(later().promise);
    await open();
    expect([silhouette(), windowOpen()]).toEqual([false, false]);
    expect(field()).not.toBeNull();
  });

  it('прошедший окно в следующий заход не ждёт: отметка поставлена согласием', async () => {
    m.getDisclaimer.mockResolvedValue(notAccepted);
    await open();
    await giveConsent();
    cleanup();
    m.getDisclaimer.mockReturnValue(later().promise);
    await open();
    expect(silhouette()).toBe(false);
  });

  it('форму нажал, но не сохранил (сбой или закрыл вкладку) — следующий заход спрашивает снова', async () => {
    localStorage.setItem('why_seen_v1', '1');
    m.getSettings.mockResolvedValue({ addressForm: null });
    m.updateSettings.mockRejectedValue(new Error('net'));
    await open();
    fireEvent.click(screen.getByRole('button', { name: 'на вы' }));
    fireEvent.click(screen.getByRole('button', { name: 'Начать' }));
    await flush();
    expect(m.updateSettings).toHaveBeenCalledTimes(1);
    cleanup();
    localStorage.setItem('address_form', 'vy'); // кэш показа: провайдер кладёт его по нажатию
    const settings = later<{ addressForm: null }>();
    m.getSettings.mockReturnValue(settings.promise);
    await open();
    expect(silhouette()).toBe(true);
    await act(async () => settings.resolve({ addressForm: null }));
    expect(screen.getByRole('button', { name: 'на вы' })).toBeTruthy();
  });

  it('вышла новая редакция согласия — ждём ответ, как в первый раз', async () => {
    returning();
    localStorage.setItem('consent_version_ok', 'old');
    m.getDisclaimer.mockReturnValue(later().promise);
    await open();
    expect(silhouette()).toBe(true);
  });

  it('сервер говорит «согласия нет» — окно встаёт и у вернувшегося, отметка снята', async () => {
    returning();
    m.getDisclaimer.mockResolvedValue(notAccepted);
    await open();
    expect(windowOpen()).toBe(true);
    expect(localStorage.getItem('consent_version_ok')).toBeNull();
  });
});
