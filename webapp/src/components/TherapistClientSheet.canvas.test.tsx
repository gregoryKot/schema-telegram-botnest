// @vitest-environment jsdom
// Проводка «Открыть на холсте» в кабинете терапевта: кнопка в листе «Схема» вкладки
// «Концептуализация» создаёт карту, кабинет переключается на «Карту режимов» и
// просит селектор открыть именно её (initialMapId). Сам селектор — стаб с
// печатью пропсов: его выбор карты проверен в ModeMapSelector.test.tsx.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { useState } from 'react';
import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom'; // вкладки кабинета живут в адресе (useClientTabRoute)
import { TherapistClientSheet } from './TherapistClientSheet';

vi.mock('../api', () => ({
  api: {
    getTherapyPlan: vi.fn(() => Promise.resolve([])), getTherapyPath: vi.fn(() => Promise.resolve({ path: null })), listModeMaps: vi.fn(() => Promise.resolve([])),
    getGuideMarks: () => Promise.resolve({ marks: [] }),
    getTherapyClients: vi.fn(),
    getTherapyInvites: vi.fn(() => Promise.resolve([])),
    getCardClaims: vi.fn(() => Promise.resolve([])),
    revokeTherapyInvite: vi.fn(),
    getTherapyTasksForClient: vi.fn(),
    getTherapistNotes: vi.fn(),
    getConceptualization: vi.fn(),
    getTherapyClientData: vi.fn(),
    getClientSchemaNotes: vi.fn(),
    getClientModeNotes: vi.fn(),
    getTherapyClientHistory: vi.fn(),
    getClientDiary: vi.fn(),
    saveConceptualization: vi.fn(),
    createModeMap: vi.fn(),
    updateModeMap: vi.fn(),
    deleteModeMap: vi.fn(),
    trackEvent: vi.fn(),
  },
  reportClientError: vi.fn(),
}));
vi.mock('./ModeMapSelector', () => ({
  ModeMapSelector: ({ clientId, initialMapId }: { clientId: number; initialMapId?: number }) => (
    <div data-testid="selector-stub">client:{clientId} initial:{String(initialMapId)}</div>
  ),
}));
import { api } from '../api';
import { openSchemaSheet } from './therapist/schemaSheet.test-helpers';

const mockApi = api as unknown as Record<string, ReturnType<typeof vi.fn>>;

const concept = {
  id: 1, therapistId: 1, clientId: 7, schemaIds: [], modeIds: ['vulnerable_child'],
  earlyExperience: null, unmetNeeds: null, triggers: null, copingStyles: null, goals: null,
  currentProblems: null, modeTransitions: null, modeLinks: [], schemaLinks: [],
  modeMapNodes: [], modeMapEdges: [], history: [], updatedAt: '2026-10-01T00:00:00.000Z',
};

beforeEach(() => {
  vi.clearAllMocks();
  mockApi.getTherapyClients.mockResolvedValue([
    { telegramId: 7, urlCode: 'aaaaaaah', name: 'Анна', clientAlias: null, streak: 0, lastActiveDate: null, todayIndex: null,
      recentIndexHistory: [], relationCreatedAt: '2026-01-01T00:00:00.000Z', therapyStartDate: null,
      nextSession: null, meetingDays: [], schemaIds: [] },
  ]);
  mockApi.getTherapyTasksForClient.mockResolvedValue([]);
  mockApi.getTherapistNotes.mockResolvedValue({ notes: [], total: 0 });
  mockApi.getConceptualization.mockResolvedValue(concept);
  mockApi.getTherapyClientData.mockResolvedValue(null);
  mockApi.getClientSchemaNotes.mockResolvedValue([]);
  mockApi.getClientModeNotes.mockResolvedValue([]);
  mockApi.getTherapyClientHistory.mockResolvedValue([]);
  mockApi.getClientDiary.mockResolvedValue([]);
  mockApi.createModeMap.mockResolvedValue({ id: 55, title: 'x', kind: 'concept' });
  mockApi.updateModeMap.mockResolvedValue({});
});
afterEach(() => cleanup());

function Wrapper() {
  const [view, setView] = useState<'list' | 'client'>('list');
  return <TherapistClientSheet view={view} onViewChange={setView} onClose={vi.fn()} />;
}

describe('TherapistClientSheet — «Открыть на холсте»', () => {
  it('создаёт карту, переключает на «Графические карты» и просит селектор открыть именно её', async () => {
    render(<MemoryRouter><Wrapper /></MemoryRouter>);
    fireEvent.click(await screen.findByText('Анна'));
    await screen.findByText('Обзор');
    fireEvent.click(screen.getByRole('tab', { name: 'Схемы и план' }));
    await screen.findByRole('button', { name: 'Ещё действия' });
    openSchemaSheet();
    fireEvent.click(screen.getByRole('button', { name: 'Открыть на холсте' }));

    const stub = await screen.findByTestId('selector-stub');
    expect(stub.textContent).toBe('client:aaaaaaah initial:55');
    // карта сначала сохранена, потом показана: на холсте не пусто
    expect(mockApi.updateModeMap).toHaveBeenCalledWith(55, expect.objectContaining({ nodes: expect.any(Array) }));
    expect(screen.queryByRole('button', { name: 'Ещё действия' })).toBeNull();
  });

  it('отказ создания: остаёмся на вкладке с сообщением, селектор не открывается', async () => {
    mockApi.createModeMap.mockRejectedValue(new Error('500'));
    render(<MemoryRouter><Wrapper /></MemoryRouter>);
    fireEvent.click(await screen.findByText('Анна'));
    await screen.findByText('Обзор');
    fireEvent.click(screen.getByRole('tab', { name: 'Схемы и план' }));
    await screen.findByRole('button', { name: 'Ещё действия' });
    openSchemaSheet();
    fireEvent.click(screen.getByRole('button', { name: 'Открыть на холсте' }));

    await waitFor(() => expect(screen.getByRole('alert')).toBeTruthy());
    expect(screen.queryByTestId('selector-stub')).toBeNull();
  });
});
