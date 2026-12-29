// @vitest-environment jsdom
// Лист «Схема случая» во вкладке «Концептуализация»: кнопка «Схема» в шапке. Цепочка на НАСТОЯЩЕМ
// useClientDetail и useHistorySheet (MemoryRouter; мок только сети и html-to-image):
// кнопка → окно → правка → «Закрыть» (✕) → правка видна в «Полях».
import { useEffect, useRef } from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, useLocation, useNavigate } from 'react-router-dom';
import { AddressFormContext } from '../../utils/addressForm';

vi.mock('../../api', () => ({
  api: {
    getGuideMarks: () => Promise.resolve({ marks: [] }),
    getTherapyTasksForClient: vi.fn(),
    getTherapistNotes: vi.fn(),
    getConceptualization: vi.fn(),
    getTherapyClientData: vi.fn(),
    getClientSchemaNotes: vi.fn(),
    getClientModeNotes: vi.fn(),
    getTherapyClientHistory: vi.fn(),
    getClientDiary: vi.fn(),
    saveConceptualization: vi.fn(),
    trackEvent: vi.fn(),
    createModeMap: vi.fn(),
    updateModeMap: vi.fn(),
    deleteModeMap: vi.fn(),
  },
  reportClientError: vi.fn(),
}));
const toPng = vi.fn();
vi.mock('html-to-image', () => ({ toPng: (...a: unknown[]) => toPng(...a) }));
import { api } from '../../api';
import { ClientConceptTab } from './ClientConceptTab';
import { useClientDetail } from './useClientDetail';
import { conceptServer } from './conceptServer.test-helpers';
import { openSchemaSheet } from './schemaSheet.test-helpers';

const mockApi = api as unknown as Record<string, ReturnType<typeof vi.fn>>;
let srv = conceptServer(null); // строка на «сервере»: сайт шлёт патч, проверяем итог

const CLIENT = {
  telegramId: 7, urlCode: 'aaaaaaah', name: 'Анна', clientAlias: null, streak: 0, lastActiveDate: null,
  todayIndex: null, recentIndexHistory: [], relationCreatedAt: '2026-01-01',
  therapyStartDate: null, nextSession: null, meetingDays: [], schemaIds: [],
};
const concept = () => ({
  id: 1, therapistId: 1, clientId: 7,
  schemaIds: ['failure'], modeIds: ['punitive_critic'],
  earlyExperience: null, unmetNeeds: null, triggers: null, copingStyles: null,
  goals: null, currentProblems: null, modeTransitions: null,
  modeLinks: [{
    modeId: 'punitive_critic', alias: 'Судья', schemaIds: ['failure'], needIds: ['limits'],
    origin: 'строгий отец', manifest: 'Ты опять всё испортил', strategy: '',
  }],
  schemaLinks: [], modeMapNodes: [], modeMapEdges: [], history: [],
  updatedAt: '2026-10-01T00:00:00.000Z',
});

const onOpenCanvas = vi.fn();
const CIRCLE = 'Базовые эмоциональные потребности';
const isCircle = (_: string, el: Element | null) => el?.tagName === 'text' && el.textContent === CIRCLE; // подпись в две строки

function Harness({ withHandler = true }: { withHandler?: boolean }) {
  const detail = useClientDetail({ switchView: () => {}, setClients: () => {} });
  const opened = useRef(false);
  useEffect(() => {
    if (opened.current) return;
    opened.current = true;
    void detail.openClient(CLIENT as never);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  if (!detail.selectedClient || detail.tabLoading) return <div>загрузка</div>;
  return <ClientConceptTab detail={detail} onOpenCanvas={withHandler ? onOpenCanvas : undefined} />;
}

/** Нажатие «Назад» в браузере + след листа в истории (state.__sheetId есть, пока лист не свёрнут). */
function BrowserBack() {
  const navigate = useNavigate();
  const { state } = useLocation();
  return (
    <>
      <button type="button" onClick={() => navigate(-1)}>браузерная назад</button>
      <output data-testid="history">{(state as { __sheetId?: string } | null)?.__sheetId ? 'лист в истории' : 'листа нет'}</output>
    </>
  );
}

async function openTab(withHandler = true) {
  render(
    <MemoryRouter>
      <AddressFormContext.Provider value={{ form: 'ty', setForm: vi.fn() }}>
        <Harness withHandler={withHandler} />
        <BrowserBack />
      </AddressFormContext.Provider>
    </MemoryRouter>,
  );
  await screen.findByRole('button', { name: 'Ещё действия' }); // шапка вкладки без заголовка (#906)
  await flushEffects();
}

/**
 * findBy/waitFor отпускают тест, как только узел появился в DOM, а useEffect графа
 * (concept_graph_open) React запускает отдельной задачей планировщика. Под нагрузкой
 * полного прогона счётчик читался раньше эффекта и был 0. act() дожидается эффектов.
 */
const flushEffects = () => act(async () => {});

const openSheet = () => { openSchemaSheet(); return sheet()!; };
const sheet = () => screen.queryByRole('dialog', { name: 'Схема случая' });
const trackedCount = (name: string) => mockApi.trackEvent.mock.calls.filter((c) => c[0] === name).length;
const history = () => screen.getByTestId('history').textContent;

beforeEach(() => {
  vi.clearAllMocks();
  mockApi.getTherapyTasksForClient.mockResolvedValue([]);
  mockApi.getTherapistNotes.mockResolvedValue({ notes: [], total: 0 });
  mockApi.getTherapyClientData.mockResolvedValue(null);
  mockApi.getClientSchemaNotes.mockResolvedValue([]);
  mockApi.getClientModeNotes.mockResolvedValue([]);
  mockApi.getTherapyClientHistory.mockResolvedValue([]);
  mockApi.getClientDiary.mockResolvedValue([]);
  mockApi.getConceptualization.mockResolvedValue(concept());
  srv = conceptServer(concept());
  mockApi.saveConceptualization.mockImplementation(srv.save);
  mockApi.createModeMap.mockResolvedValue({ id: 41, title: 'x', kind: 'concept' });
  mockApi.updateModeMap.mockResolvedValue({});
  mockApi.deleteModeMap.mockResolvedValue(undefined);
  toPng.mockResolvedValue('data:image/png;base64,AAAA');
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

describe('лист «Схема»: открытие и закрытие', () => {
  it('кнопка «Схема» открывает диалог; до клика ни диалога, ни графа', async () => {
    await openTab();
    expect(sheet()).toBeNull();
    expect(screen.queryByText(isCircle)).toBeNull();
    const dialog = openSheet();
    expect(within(dialog).getByRole('heading', { name: 'Схема случая' })).toBeTruthy();
    expect(within(dialog).getAllByText(isCircle).length).toBeGreaterThan(0);
  });

  it('«Закрыть» — кнопка дизайн-системы (44px), закрывает лист и снимает запись истории', async () => {
    await openTab();
    openSheet();
    expect(history()).toBe('лист в истории');
    const btn = within(sheet()!).getByRole('button', { name: 'Закрыть' });
    expect(btn.className).toContain('ds-btn');
    expect(btn.className).not.toContain('ds-btn--sm');
    fireEvent.click(btn);
    await waitFor(() => expect(sheet()).toBeNull());
    expect(history()).toBe('листа нет');
    expect(screen.queryByText(isCircle)).toBeNull();
  });

  it('лист закрывается и «Назад» браузера, и Escape; история не остаётся висеть', async () => {
    await openTab();
    openSheet();
    fireEvent.click(screen.getByRole('button', { name: 'браузерная назад' }));
    await waitFor(() => expect(sheet()).toBeNull());
    expect(history()).toBe('листа нет');

    openSheet();
    fireEvent.keyDown(document, { key: 'Escape' });
    await waitFor(() => expect(sheet()).toBeNull());
    expect(history()).toBe('листа нет');
  });
});

describe('пустая «Схема случая»', () => {
  it('без схем и режимов не предлагает скачать картинку и открыть на холсте', async () => {
    mockApi.getConceptualization.mockResolvedValue({ ...concept(), schemaIds: [], modeIds: [], modeLinks: [] });
    await openTab();
    const dialog = openSheet();
    expect(within(dialog).queryByRole('button', { name: /Скачать картинкой/ })).toBeNull();
    expect(within(dialog).queryByRole('button', { name: 'Открыть на холсте' })).toBeNull();
    expect(within(dialog).getByRole('button', { name: 'Закрыть' })).toBeTruthy();
  });
});

describe('лист «Схема»: окно поверх экрана', () => {
  it('открывается окном с ✕; тап по затемнению закрывает и снимает запись истории', async () => {
    await openTab();
    const dialog = openSheet();
    expect(dialog.className).toBe('cfs-window');
    fireEvent.click(document.querySelector('.cfs-layer--window > .cfs-scrim')!);
    await waitFor(() => expect(sheet()).toBeNull());
    expect(history()).toBe('листа нет');
  });

  it('«На весь экран» — тот же лист на всю ширину, без второй записи истории; «Назад» закрывает', async () => {
    await openTab();
    fireEvent.click(within(openSheet()).getByRole('button', { name: 'Ещё действия' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'На весь экран' }));
    const full = sheet()!;
    expect(full.classList.contains('cfs-window')).toBe(false);
    expect(full.style.position).toBe('fixed'); // полный лист на весь экран
    fireEvent.click(within(full).getByRole('button', { name: 'Ещё действия' }));
    expect(screen.queryByRole('menuitem', { name: 'На весь экран' })).toBeNull();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(history()).toBe('лист в истории');
    fireEvent.click(within(full).getByRole('button', { name: 'Назад' }));
    await waitFor(() => expect(sheet()).toBeNull());
    expect(history()).toBe('листа нет');
  });
});

describe('лист «Схема»: правка видна во вкладке', () => {
  it('имя режима из листа после «Закрыть» — в бланке и на сервере (сохранил → нашёл)', async () => {
    await openTab();
    const dialog = openSheet();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Карающий Критик: связи' }));
    fireEvent.change(within(dialog).getByLabelText('Как называет клиент'), { target: { value: 'Судья Иванов' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Закрыть' }));
    await waitFor(() => expect(sheet()).toBeNull());

    const modes = screen.getByRole('region', { name: 'Режимы' });
    expect(within(modes).getByText(/«Судья Иванов»/)).toBeTruthy();
    await waitFor(() => expect(mockApi.saveConceptualization).toHaveBeenCalled(), { timeout: 4000 });
    expect((srv.state.modeLinks as { alias: string }[])[0].alias).toBe('Судья Иванов');
  });
});

describe('лист «Схема»: панель', () => {
  it('«Скачать картинкой» снимает граф из листа', async () => {
    await openTab();
    const dialog = openSheet();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Ещё действия' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Скачать картинкой' }));
    await waitFor(() => expect(toPng).toHaveBeenCalledTimes(1));
    expect(dialog.contains(toPng.mock.calls[0][0])).toBe(true);
    expect(toPng.mock.calls[0][0].textContent).toContain(CIRCLE);
  });

  it('«Открыть на холсте»: карта создана, лист закрыт через goBack, переход выполнен', async () => {
    await openTab();
    fireEvent.click(within(openSheet()).getByRole('button', { name: 'Открыть на холсте' }));
    await waitFor(() => expect(onOpenCanvas).toHaveBeenCalledWith(41));
    expect(mockApi.trackEvent).toHaveBeenCalledWith('concept_canvas_open');
    await waitFor(() => expect(history()).toBe('листа нет'));
  });

  it('вкладке некуда вести (нет onOpenCanvas) — «Открыть на холсте» нет, кнопкой встаёт «Скачать»', async () => {
    await openTab(false);
    const dialog = openSheet();
    expect(within(dialog).queryByRole('button', { name: /холсте/ })).toBeNull();
    expect(within(dialog).getByRole('button', { name: /Скачать картинкой/ })).toBeTruthy();
  });
});

describe('лист «Схема»: аналитика', () => {
  it('каждое открытие листа шлёт concept_graph_open один раз, без meta; вкладка без листа — ничего', async () => {
    await openTab();
    expect(mockApi.trackEvent).not.toHaveBeenCalled();

    openSheet();
    await flushEffects();
    expect(trackedCount('concept_graph_open')).toBe(1);
    expect(mockApi.trackEvent).toHaveBeenCalledWith('concept_graph_open');

    fireEvent.click(within(sheet()!).getByRole('button', { name: 'Закрыть' }));
    await waitFor(() => expect(sheet()).toBeNull());
    expect(trackedCount('concept_graph_open')).toBe(1);

    openSheet();
    await flushEffects();
    expect(trackedCount('concept_graph_open')).toBe(2);
    expect(trackedCount('concept_graph_fullscreen')).toBe(0);
  });
});
