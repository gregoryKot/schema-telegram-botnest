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
    getSettings: vi.fn(), updateSettings: vi.fn(),
  },
  reportClientError: vi.fn(),
}));
vi.mock('../../utils/addressForm', () => ({ useTr: () => (ty: string) => ty, useSetAddressForm: () => vi.fn() }));
vi.mock('../../utils/therapistContact', () => ({ cacheClientRelation: vi.fn() }));
const requestTasksOpen = vi.hoisted(() => vi.fn());
vi.mock('../../sections/tasks/tasksLaunch', () => ({ requestTasksOpen }));
import { api, reportClientError } from '../../api';
import { cacheClientRelation } from '../../utils/therapistContact';
import { EntryFlows } from './EntryFlows';

const m = api as unknown as Record<string, ReturnType<typeof vi.fn>>;

function setup(onDone = vi.fn()) {
  const ov = { setTrackerNeedId: vi.fn(), setShowTrackerOverlay: vi.fn(), openSchema: vi.fn() };
  render(
    <MemoryRouter initialEntries={['/today?startapp=x']}>
      <EntryFlows ov={ov as never} onDone={onDone} />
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
    // с именем терапевта, закрывается по «Понятно».
    expect(await screen.findByText(/Терапевт Анна видит/)).toBeTruthy();
    fireEvent.click(screen.getByText('Понятно'));
    await waitFor(() => expect(screen.queryByText('Доступ открыт')).toBeNull());
  });

  // Живой проход 2026-12-25: закрыл вкладку, не ответив, — приглашение пропадало навсегда.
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
      await screen.findByText('Доступ открыт'); // «Понятно» не нажато: доступ уже есть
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
    // Экран согласий открывается приветствием: ссылка ждёт и на нём.
    await screen.findByText('БЕТА-ВЕРСИЯ');
    expect(screen.queryByText('Присоединиться к паре?')).toBeNull();
    expect(m.joinPair).not.toHaveBeenCalled();
  });
});

// QA 2026-11: вопрос «Как удобнее общаться?» открывался под согласиями, потом —
// после них, и согласия звучали на «ты» до выбора формы (A-З7). Теперь очередь как
// в мини-аппе: вопрос → согласия → ссылка-приглашение → конец очереди (onDone).
describe('EntryFlows — очередь: вопрос «ты/вы» первым, один слой за раз', () => {
  const PICKER = 'Как удобнее общаться?';
  // Вопрос открыт и его запись в истории легла (useHistorySheet пушит в эффекте).
  async function pickerShown() {
    expect(await screen.findByText(PICKER)).toBeTruthy();
    await act(async () => {});
  }

  it('вопрос «ты/вы» до согласий: пока он открыт, согласий нет; после ответа — согласия', async () => {
    m.getDisclaimer.mockResolvedValue({ accepted: false, version: null });
    m.getSettings.mockResolvedValue({ addressForm: null });
    const ov = setup();
    await pickerShown();
    expect(screen.queryByText('БЕТА-ВЕРСИЯ')).toBeNull();

    fireEvent.click(screen.getByText('На «вы»'));
    expect(await screen.findByText('БЕТА-ВЕРСИЯ')).toBeTruthy();
    expect(screen.queryByText(PICKER)).toBeNull();
    expect(m.updateSettings).toHaveBeenCalledWith({ addressForm: 'vy' });
    expect(ov.onDone).not.toHaveBeenCalled();

    fireEvent.click(screen.getByText('Далее'));
    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(screen.getByText('Далее'));
    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(screen.getByText('Начать'));
    await waitFor(() => expect(ov.onDone).toHaveBeenCalledWith(true));
    expect(screen.queryByText('Важно знать')).toBeNull();
  });

  it('«Позже» тоже пропускает к согласиям', async () => {
    m.getDisclaimer.mockResolvedValue({ accepted: false, version: null });
    m.getSettings.mockResolvedValue({ addressForm: null });
    setup();
    await pickerShown();
    fireEvent.click(screen.getByText('Позже'));
    expect(await screen.findByText('БЕТА-ВЕРСИЯ')).toBeTruthy();
  });

  it('настройки не загрузились — вопрос не запирает вход: сразу согласия, сбой в отчёт', async () => {
    m.getDisclaimer.mockResolvedValue({ accepted: false, version: null });
    m.getSettings.mockRejectedValue(new Error('offline'));
    setup();
    expect(await screen.findByText('БЕТА-ВЕРСИЯ')).toBeTruthy();
    expect(reportClientError).toHaveBeenCalledWith(expect.objectContaining({ message: expect.stringContaining('address picker') }));
  });

  it('ссылка-приглашение ждёт вопроса и согласий; конец очереди — только после неё', async () => {
    startParam = 'pair_Z';
    m.getSettings.mockResolvedValue({ addressForm: null });
    const ov = setup();
    await pickerShown();
    expect(screen.queryByText('Присоединиться к паре?')).toBeNull();
    fireEvent.click(screen.getByText('Позже'));
    expect(await screen.findByText('Присоединиться к паре?')).toBeTruthy();
    expect(ov.onDone).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText('Не сейчас'));
    await waitFor(() => expect(ov.onDone).toHaveBeenCalledWith(true));
  });

  it('спрашивать нечего (форма выбрана, согласия есть, ссылки нет) — конец очереди сразу, слоёв нет', async () => {
    const ov = setup();
    await waitFor(() => expect(ov.onDone).toHaveBeenCalledWith(true));
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});

describe('EntryFlows — подсказка о напоминании и дисклеймер терапевта', () => {
  it('пока открыт дисклеймер терапевта подсказки нет; после закрытия появляется', async () => {
    m.getSettings.mockResolvedValue({ addressForm: 'ty', notifyEnabled: true, notifyReminderEnabled: true });
    const ov = { setTrackerNeedId: vi.fn(), setShowTrackerOverlay: vi.fn(), openSchema: vi.fn(), showTherapistDisclaimer: true };
    const ui = (o: typeof ov) => (
      <MemoryRouter initialEntries={['/today?startapp=x']}><EntryFlows ov={o as never} onDone={vi.fn()} /></MemoryRouter>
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
