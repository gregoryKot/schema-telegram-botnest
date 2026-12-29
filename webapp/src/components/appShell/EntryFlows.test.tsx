// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { CONSENT_VERSION } from '../../../../shared/src/onboarding/consents';

let startParam: string | null = null;
vi.mock('../../../../shared/src/host', () => ({
  getHost: () => ({ startParam: () => startParam }),
}));
vi.mock('../../api', () => ({
  api: {
    getDisclaimer: vi.fn(), acceptDisclaimer: vi.fn(), trackEvent: vi.fn(),
    joinPair: vi.fn(), joinTherapy: vi.fn(), getTherapyRelation: vi.fn(), previewTherapyInvite: vi.fn(),
    getSettings: vi.fn(), updateSettings: vi.fn(), getJourney: vi.fn(), getProfile: vi.fn(),
  },
  reportClientError: vi.fn(),
}));
vi.mock('../../utils/addressForm', () => ({ useTr: () => (ty: string) => ty, useAddressForm: () => 'ty', useSetAddressForm: () => vi.fn() }));
vi.mock('../../utils/therapistContact', () => ({ cacheClientRelation: vi.fn() }));
const requestTasksOpen = vi.hoisted(() => vi.fn());
vi.mock('../../sections/tasks/tasksLaunch', () => ({ requestTasksOpen }));
import { api } from '../../api';
import { cacheClientRelation } from '../../utils/therapistContact';
import { EntryHost } from './EntryFlows.test-helpers';

const m = api as unknown as Record<string, ReturnType<typeof vi.fn>>;

function setup(onDone = vi.fn()) {
  const ov = { setTrackerNeedId: vi.fn(), setShowTrackerOverlay: vi.fn(), openSchema: vi.fn() };
  render(
    <MemoryRouter initialEntries={['/today?startapp=x']}>
      <EntryHost ov={ov as never} onDone={onDone} />
    </MemoryRouter>,
  );
  return Object.assign(ov, { onDone });
}

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  sessionStorage.clear();
  startParam = null;
  m.getDisclaimer.mockResolvedValue({ accepted: true, version: CONSENT_VERSION });
  m.acceptDisclaimer.mockResolvedValue(undefined);
  m.joinTherapy.mockResolvedValue(undefined);
  m.getTherapyRelation.mockResolvedValue({ therapistChatUrl: 'tg://user?id=7', partnerName: 'Т' });
  m.previewTherapyInvite.mockResolvedValue({ therapistName: 'Анна' });
  m.getSettings.mockResolvedValue({ addressForm: 'ty' });
  m.updateSettings.mockResolvedValue({});
  m.getJourney.mockResolvedValue({ items: [{}] }); // записи есть: экран первого входа не нужен
  m.getProfile.mockResolvedValue({ name: null, role: 'CLIENT' });
});
afterEach(cleanup);

describe('EntryFlows', () => {
  it('therapy_ из ссылки: экран согласия, вызова нет до кнопки; после — joinTherapy и обновление связи', async () => {
    startParam = 'therapy_ABC';
    setup();
    await screen.findByText('Открыть доступ терапевту?');
    expect(m.joinTherapy).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText('Присоединиться'));
    await waitFor(() => expect(m.joinTherapy).toHaveBeenCalledWith('ABC'));
    await waitFor(() => expect(cacheClientRelation).toHaveBeenCalledTimes(1));
    // Инцидент 2026-10-26: окно молча закрывалось — теперь «Доступ открыт»
    // с именем терапевта, закрывается по «Закрыть».
    expect(await screen.findByText(/Терапевт Анна видит/)).toBeTruthy();
    fireEvent.click(screen.getByText('Закрыть'));
    await waitFor(() => expect(screen.queryByText('Доступ открыт')).toBeNull());
  });

  // Закрыл вкладку, не ответив, — приглашение пропадало навсегда.
  const TITLE = 'Открыть доступ терапевту?';
  async function openAndClose(answer?: () => Promise<void> | void) {
    setup();
    await screen.findByText(TITLE);
    await act(async () => {}); // запись листа в истории легла (useHistorySheet пушит в эффекте)
    await answer?.();
    cleanup(); // вкладка закрыта, следующая открывается без ссылки
    sessionStorage.clear();
    startParam = null;
  }

  it('закрыл вкладку без ответа — при следующем открытии вопрос на месте', async () => {
    startParam = 'therapy_ABC';
    await openAndClose();
    setup();
    expect(await screen.findByText(TITLE)).toBeTruthy();
  });

  it('закрыл, пока «Присоединиться» ждёт сервер, — вопрос на месте', async () => {
    startParam = 'therapy_ABC';
    m.joinTherapy.mockReturnValue(new Promise(() => {}));
    await openAndClose(() => { fireEvent.click(screen.getByText('Присоединиться')); });
    setup();
    expect(await screen.findByText(TITLE)).toBeTruthy();
  });

  it.each([
    ['«Не сейчас»', async () => {
      fireEvent.click(screen.getByText('Не сейчас'));
      await waitFor(() => expect(screen.queryByText(TITLE)).toBeNull());
    }],
    ['присоединение', async () => {
      fireEvent.click(screen.getByText('Присоединиться'));
      await screen.findByText('Доступ открыт'); // «Закрыть» не нажато: доступ уже есть
    }],
  ])('после ответа (%s) вопрос не возвращается', async (_n, answer) => {
    startParam = 'therapy_ABC';
    await openAndClose(answer);
    const ov = setup();
    await waitFor(() => expect(ov.onDone).toHaveBeenCalledWith(true));
    expect(screen.queryByText(TITLE)).toBeNull();
  });

  it('tracker открывает трекер', async () => {
    startParam = 'tracker';
    const ov = setup();
    await waitFor(() => expect(ov.setShowTrackerOverlay).toHaveBeenCalledWith(true));
  });

  // Аудит 2026-11, U2: кнопки уведомлений о тесте и задании вели на «Сегодня».
  it('ysq открывает тест на схемы', async () => {
    startParam = 'ysq';
    const ov = setup();
    await waitFor(() => expect(ov.openSchema).toHaveBeenCalledWith({ startTest: true }));
  });

  it('tasks_<id> просит «Ещё» открыть это задание', async () => {
    startParam = 'tasks_5';
    setup();
    await waitFor(() => expect(requestTasksOpen).toHaveBeenCalledWith(5));
  });

  it('ссылка ждёт согласий: пока экран согласий открыт, присоединения нет', async () => {
    startParam = 'pair_Z';
    m.getDisclaimer.mockResolvedValue({ accepted: false, version: null });
    setup();
    await screen.findByRole('button', { name: 'Начать' });
    expect(screen.queryByText('Присоединиться к паре?')).toBeNull();
    expect(m.joinPair).not.toHaveBeenCalled();
  });

  it('спрашивать нечего (форма выбрана, согласия есть, ссылки нет) — конец очереди сразу, слоёв нет', async () => {
    const ov = setup();
    await waitFor(() => expect(ov.onDone).toHaveBeenCalledWith(true));
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});

describe('EntryFlows — подсказка о напоминании и дисклеймер терапевта', () => {
  const reminderOn = { addressForm: 'ty', notifyEnabled: true, notifyReminderEnabled: true };

  it('не раньше первой записи: записей нет — подсказки нет, очередь кончается', async () => {
    localStorage.setItem('why_seen_v1', '1');
    m.getSettings.mockResolvedValue(reminderOn);
    m.getJourney.mockResolvedValue({ items: [] });
    const ov = setup();
    await waitFor(() => expect(ov.onDone).toHaveBeenCalledWith(true));
    expect(screen.queryByText('Вечернее напоминание')).toBeNull();
  });

  it('пока открыт дисклеймер терапевта подсказки нет; после закрытия появляется', async () => {
    m.getSettings.mockResolvedValue({ addressForm: 'ty', notifyEnabled: true, notifyReminderEnabled: true });
    const ov = { setTrackerNeedId: vi.fn(), setShowTrackerOverlay: vi.fn(), openSchema: vi.fn(), showTherapistDisclaimer: true };
    const ui = (o: typeof ov) => (
      <MemoryRouter initialEntries={['/today?startapp=x']}><EntryHost ov={o as never} onDone={vi.fn()} /></MemoryRouter>
    );
    const { rerender } = render(ui(ov));
    await act(async () => {});
    await waitFor(() => expect(m.getSettings).toHaveBeenCalled());
    await act(async () => {});
    expect(screen.queryByText('Хорошо')).toBeNull();
    rerender(ui({ ...ov, showTherapistDisclaimer: false }));
    expect(await screen.findByText('Хорошо')).toBeTruthy();
  });
});
