// @vitest-environment jsdom
// Сводка «Коротко» на вкладке «Концептуализация» (#902): первое, что видно, — что
// с клиентом. Стоит под шапкой и над содержанием в обоих видах (до фигур схемы и
// до карточек «Полей»), строится из тех же данных, что и схема; при пустой
// концептуализации её нет. Поверх НАСТОЯЩЕГО useClientDetail, мок только сети.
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
  telegramId: 7,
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

const digest = () => screen.getByRole('region', { name: 'Коротко' });
const head = () => document.querySelector('.tcp-head')!;
const isBefore = (a: Element, b: Element) =>
  Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
// Строка сводки словами: плашки (2026-11) — через пробел, текст — как есть.
const value = (label: string) => {
  const dd = within(digest()).getByText(label).nextElementSibling!;
  const chips = Array.from(
    dd.querySelectorAll('.cg-item, .cg-caption, .cg-line > .cg-mark'),
  );
  // значок-путь (✗, ✓, →) читается своим видом (data-mark): в тексте глифа нет
  const mark = (c: Element) =>
    (c.matches('.cg-mark') ? c : c.querySelector('.cg-mark'))?.getAttribute(
      'data-mark',
    );
  return chips.length
    ? chips
        .map((c) =>
          (c.matches('.cg-item')
            ? [c.textContent?.replace(/\u2060/g, '').replace(/·$/, ''), mark(c)]
            : [mark(c), c.textContent]
          )
            .filter(Boolean)
            .join(' '),
        )
        .join(' ')
    : dd.textContent;
};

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

describe('ClientConceptTab: сводка «Коротко»', () => {
  it('сводка под шапкой и до карточек полей; строки из данных концептуализации, строки «Цель» нет', async () => {
    await openTab(concept());
    expect(value('Схемы')).toBe('Неуспешность');
    expect(value('Режимы')).toBe(
      'Судья (Карающий Критик) arrow Здоровый Взрослый',
    );
    // схема — ссылкой в справочник, текстом без знака домена, без белого чипа
    expect(within(digest()).getByText('Неуспешность').className).toBe(
      'cg-link',
    );
    expect(
      within(digest()).getByText('Неуспешность').querySelector('.pp-art'),
    ).toBeNull();
    // у метки строки — знак раздела
    expect(
      within(digest()).getByText('Схемы').querySelector('.pp-art--row'),
    ).toBeTruthy();
    expect(value('Цикл')).toBe('Критика → Судья → уход в себя');
    expect(value('Потребности')).toBe(
      'block блокированы: Автономия meet есть опора: Самоконтроль',
    ); // плашки через пробел (value)
    expect(isBefore(head(), digest())).toBe(true);
    expect(isBefore(digest(), screen.getByText('Актуальные схемы'))).toBe(true);
    // сводка ничего не правит: кнопки в ней — только ссылки в справочник; в картинку схемы не идёт
    within(digest()).getAllByRole('button').forEach((b) => expect(b.matches('.cg-link, .cg-guide-all')).toBe(true));
    expect(digest().hasAttribute('data-export-skip')).toBe(true);
  });

  it('цель заполнена — в «Коротко» строки «Цель» нет, текст остаётся в поле «Цели схема-терапии»', async () => {
    await openTab(concept());
    expect(within(digest()).queryByText('Цель')).toBeNull();
    expect(within(digest()).queryByText('Снизить тревогу перед работой')).toBeNull();
    expect(screen.getByText('Цели схема-терапии')).toBeTruthy();
    expect((screen.getByPlaceholderText(/Что должно измениться/) as HTMLTextAreaElement).value).toBe('Снизить тревогу перед работой');
  });

  it('тап по схеме в «Коротко» раскрывает её строку в «Полях»; ни справочник, ни лист «Схема» не открываются', async () => {
    await openTab(concept());
    const row = () => document.getElementById('tcp-rec-schema-failure')!.querySelector('.tcp-rec-row')!;
    expect(row().getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(within(digest()).getByText('Неуспешность'));
    expect(row().getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByRole('region', { name: 'Схема Неуспешность: редактор' })).toBeTruthy();
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('пустая концептуализация: сводки нет, счётчика и «+ …» нет; добавить — «Добавить» в карточках', async () => {
    await openTab(
      concept({
        schemaIds: [],
        modeIds: [],
        modeLinks: [],
        schemaLinks: [],
        goals: null,
        modeTransitions: null,
      }),
    );
    expect(screen.queryByRole('region', { name: 'Коротко' })).toBeNull();
    expect(screen.queryByText(/Заполнено/)).toBeNull();
    expect(screen.queryByRole('button', { name: '+ Схемы' })).toBeNull();
    for (const n of ['Добавить: Актуальные схемы', 'Добавить: Карта режимов', 'Добавить: Запрос из справочника']) expect(screen.getByRole('button', { name: n })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Добавить: Актуальные схемы' }));
    expect(screen.getByRole('button', { name: 'Эмоциональная депривация' })).toBeTruthy();
  });
});
