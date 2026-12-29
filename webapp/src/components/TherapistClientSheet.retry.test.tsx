// @vitest-environment jsdom
// «Повторить» при сбое загрузки ростера: скелетон на время повтора, затем список без алерта.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { useState } from 'react';
import { render, screen, fireEvent, cleanup, waitFor, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { TherapistClientSheet } from './TherapistClientSheet';
import type { TherapyClientSummary } from '../api';

vi.mock('../api', () => ({
  api: {
    getTherapyClients: vi.fn(),
    getTherapyInvites: vi.fn(() => Promise.resolve([])),
    getCardClaims: vi.fn(() => Promise.resolve([])),
    trackEvent: vi.fn(),
  },
  reportClientError: vi.fn(),
}));
import { api } from '../api';
const mockApi = api as unknown as Record<string, ReturnType<typeof vi.fn>>;

const anna: TherapyClientSummary = {
  urlCode: 'aaaaaaah',
  name: 'Анна',
  clientAlias: null,
  streak: 0,
  lastActiveDate: null,
  todayIndex: null,
  recentIndexHistory: [],
  relationCreatedAt: '2026-01-01T00:00:00.000Z',
  therapyStartDate: null,
  nextSession: null,
  meetingDays: [],
  schemaIds: [],
};

beforeEach(() => { vi.clearAllMocks(); });
afterEach(() => { cleanup(); });

function Wrapper({ onClientsChange }: { onClientsChange?: (c: TherapyClientSummary[]) => void }) {
  const [view, setView] = useState<'list' | 'client'>('list');
  return <TherapistClientSheet view={view} onViewChange={setView} onClose={vi.fn()} onClientsChange={onClientsChange} />;
}

describe('TherapistClientSheet: повтор загрузки ростера', () => {
  it('сбой → «Повторить» → второй вызов отдал клиента: имя в списке, алерта нет', async () => {
    mockApi.getTherapyClients
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce([anna]);
    render(<MemoryRouter><Wrapper /></MemoryRouter>);
    await act(async () => {});

    expect(screen.getByText(/Клиенты не загрузились/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Повторить' }));

    await waitFor(() => expect(screen.getByText('Анна')).toBeTruthy());
    expect(screen.queryByText(/Клиенты не загрузились/)).toBeNull();
    expect(mockApi.getTherapyClients).toHaveBeenCalledTimes(2);
  });

  it('до ответа и при сбое меню слева не получает пустой список', async () => {
    const onClientsChange = vi.fn();
    mockApi.getTherapyClients.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce([anna]);
    render(<MemoryRouter><Wrapper onClientsChange={onClientsChange} /></MemoryRouter>);
    await act(async () => {});
    expect(onClientsChange).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Повторить' }));
    await waitFor(() => expect(onClientsChange).toHaveBeenCalled());
    expect(onClientsChange.mock.calls.every(([c]) => c.length === 1)).toBe(true);
  });
});
