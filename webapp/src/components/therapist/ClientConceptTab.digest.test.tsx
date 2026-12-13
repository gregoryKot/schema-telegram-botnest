// @vitest-environment jsdom
// «Бланк случая» вкладки «Концептуализация»: весь случай на одном экране; запись открывается
// листом с редактором; пустая концептуализация — подсказка и одно действие. Поверх НАСТОЯЩЕГО useClientDetail, мок только сети.
import { useEffect, useRef } from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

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
  },
  reportClientError: vi.fn(),
}));
import { api } from '../../api';
import { ClientConceptTab } from './ClientConceptTab';
import { useClientDetail } from './useClientDetail';

const mockApi = api as unknown as Record<string, ReturnType<typeof vi.fn>>;

const CLIENT = {
  telegramId: 7, urlCode: 'aaaaaaah',
  name: 'Анна',
  clientAlias: null,
  streak: 0,
  lastActiveDate: null,
  todayIndex: null,
  recentIndexHistory: [],
  relationCreatedAt: '2026-01-01',
  therapyStartDate: null,
  nextSession: null,
  meetingDays: [],
  schemaIds: [],
};
const link = (modeId: string, patch: Record<string, unknown> = {}) => ({
  modeId,
  alias: '',
  schemaIds: [],
  needIds: [],
  origin: '',
  manifest: '',
  strategy: '',
  ...patch,
});
const concept = (patch: Record<string, unknown> = {}) => ({
  id: 1,
  therapistId: 1,
  clientId: 7,
  schemaIds: ['failure'],
  modeIds: ['punitive_critic', 'healthy_adult'],
  earlyExperience: null,
  unmetNeeds: null,
  triggers: null,
  copingStyles: null,
  goals: 'Снизить тревогу перед работой',
  currentProblems: null,
  modeTransitions: 'Критика → Судья → уход в себя',
  modeLinks: [
    link('punitive_critic', { alias: 'Судья', schemaIds: ['failure'] }),
    link('healthy_adult', { needIds: ['limits'] }),
  ],
  schemaLinks: [
    { schemaId: 'failure', belief: '', origin: '', needIds: ['autonomy'] },
  ],
  modeMapNodes: [],
  modeMapEdges: [],
  history: [],
  updatedAt: '2026-10-01T00:00:00.000Z',
  ...patch,
});

function Harness() {
  const detail = useClientDetail({
    switchView: () => {},
    setClients: () => {},
  });
  const opened = useRef(false);
  useEffect(() => {
    if (opened.current) return;
    opened.current = true;
    void detail.openClient(CLIENT as never);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  if (!detail.selectedClient || detail.tabLoading) return <div>загрузка</div>;
  return <ClientConceptTab detail={detail} onOpenCanvas={() => {}} />;
}

async function openTab(server: unknown) {
  mockApi.getConceptualization.mockResolvedValue(server);
  render(
    <MemoryRouter>
      <Harness />
    </MemoryRouter>,
  );
  await screen.findByRole('button', { name: 'Ещё действия' }); // шапка вкладки без заголовка (#906)
}

const brief = () => document.querySelector('.tcp-blank') as HTMLElement;
const section = (title: string) => within(brief()).getByRole('region', { name: title });

beforeEach(() => {
  vi.clearAllMocks();
  mockApi.getTherapyTasksForClient.mockResolvedValue([]);
  mockApi.getTherapistNotes.mockResolvedValue({ notes: [], total: 0 });
  mockApi.getTherapyClientData.mockResolvedValue(null);
  mockApi.getClientSchemaNotes.mockResolvedValue([]);
  mockApi.getClientModeNotes.mockResolvedValue([]);
  mockApi.getTherapyClientHistory.mockResolvedValue([]);
  mockApi.getClientDiary.mockResolvedValue([]);
  mockApi.saveConceptualization.mockImplementation(
    async (_id: number, body: Record<string, unknown>) => concept(body),
  );
});
afterEach(() => cleanup());

describe('ClientConceptTab: «Бланк случая»', () => {
  it('разделы на одном экране: запрос и цель крупно, потребности со статусом из связей, режимы четырьмя листами групп', async () => {
    await openTab(concept({ currentProblems: 'Тревога перед встречами' }));
    expect(brief().hasAttribute('data-export-skip')).toBe(true);
    expect(within(section('Запрос')).getByText('Тревога перед встречами').className).toBe('tcp-blank-big');
    expect(within(section('Цель')).getByText('Снизить тревогу перед работой')).toBeTruthy();
    expect(section('Потребности').textContent).toMatch(/Автономия.*Самоконтроль/);
    expect(section('Потребности').textContent).toMatch(/блокирована|есть опора/);
    expect(section('Потребности').textContent).toMatch(/Статус виден по связям/);
    const sheets = Array.from(section('Режимы').querySelectorAll('.tcp-kg')).map((k) => k.getAttribute('aria-label'));
    expect(sheets).toEqual(['Критикующие режимы', 'Детские режимы', 'Копинговые режимы', 'Здоровые режимы']);
    expect(within(section('Режимы')).getByRole('region', { name: 'Критикующие режимы' }).textContent).toContain('Карающий Критик');
    expect(within(section('Режимы')).getByRole('region', { name: 'Здоровые режимы' }).textContent).not.toContain('Карающий');
  });

  it('тап по режиму открывает его лист', async () => {
    await openTab(concept());
    fireEvent.click(within(section('Режимы')).getByRole('button', { name: /Карающий Критик/ }));
    expect(screen.getByRole('dialog', { name: 'Судья' })).toBeTruthy();
  });

  it('тап по схеме открывает её лист: герой, вкладка с именем «Анна», правка уходит патчем schemaLinks; «Закрыть» снимает лист', async () => {
    await openTab(concept());
    fireEvent.click(within(section('Схемы')).getByText('Неуспешность'));
    const sheet = screen.getByRole('dialog', { name: 'Неуспешность' });
    expect(within(sheet).getByRole('heading', { name: 'Неуспешность' })).toBeTruthy();
    expect(within(sheet).getByRole('tab', { name: 'Анна' }).getAttribute('aria-selected')).toBe('true');
    fireEvent.change(within(sheet).getByLabelText('Во что человек верит'), { target: { value: 'Я хуже других' } });
    const sent = () => mockApi.saveConceptualization.mock.calls.flatMap((c) => (c[1] as { schemaLinksPatch?: { upsert: { belief: string }[] } }).schemaLinksPatch?.upsert ?? []);
    await vi.waitFor(() => expect(sent().map((l) => l.belief)).toContain('Я хуже других'), { timeout: 3000 });
    // связанный режим — строкой «Связано · режимы»
    expect(within(sheet).getByRole('region', { name: 'Связано · режимы' }).textContent).toContain('Судья');
    fireEvent.click(within(sheet).getByRole('button', { name: 'Закрыть' }));
    await vi.waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('пустая концептуализация: вместо бланка — подсказка и «Добавить первую схему», он открывает выбор схем', async () => {
    await openTab(concept({ schemaIds: [], modeIds: [], modeLinks: [], schemaLinks: [], goals: null, modeTransitions: null }));
    expect(brief()).toBeNull();
    const empty = screen.getByRole('region', { name: 'Концептуализация пуста' });
    expect(empty.textContent).toContain('одну карту случая');
    expect(within(empty).getAllByRole('button')).toHaveLength(1);
    fireEvent.click(within(empty).getByRole('button', { name: 'Добавить первую схему' }));
    expect(brief()).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Эмоциональная депривация' })).toBeTruthy();
  });
});
