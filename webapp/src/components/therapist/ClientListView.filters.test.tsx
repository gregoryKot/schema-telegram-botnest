// @vitest-environment jsdom
// Фильтры списка клиентов (#1840, П1): «Все · Сегодня встреча · Требуют внимания · Офлайн» — признаки
// «Сегодня» терапевта; «Требуют внимания» не берёт офлайн-карточку (у неё активности не бывает).
import { describe, it, expect, vi, afterEach } from 'vitest';
import { useState } from 'react';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { ClientListView } from './ClientListView';
import { useAddClient } from './useAddClient';
import type { RosterStatus } from './rosterModel';
import type { TherapyClientSummary } from '../../api';

vi.mock('../../api', () => ({
  api: {
    addVirtualClient: vi.fn(), createTherapyInvite: vi.fn(),
    getTherapyInvites: vi.fn(() => Promise.resolve([])), revokeTherapyInvite: vi.fn(),
    getCardClaims: vi.fn(() => Promise.resolve([])), resolveCardClaim: vi.fn(),
  },
}));

const base = { clientAlias: null, streak: 0, meetingDays: [], schemaIds: [], recentIndexHistory: [], lastActiveDate: null, todayIndex: null } as const;
const CLIENTS = [
  { ...base, telegramId: 1, urlCode: 'aaaaaaab', name: 'Отмечалась', daysSinceActive: 0 },
  { ...base, telegramId: 2, urlCode: 'aaaaaaac', name: 'Вчерашний', lastActiveDate: '2026-11-11', daysSinceActive: 1 },
  { ...base, telegramId: 4, urlCode: 'aaaaaaae', name: 'Тихий', lastActiveDate: '2026-11-01', daysSinceActive: 9 },
  { ...base, telegramId: -3, urlCode: 'nnnnnnnd', offline: true, name: 'Без бота', daysSinceActive: null },
] as unknown as TherapyClientSummary[];

function Host({ failed = false }: { failed?: boolean }) {
  const [clients, setClients] = useState<TherapyClientSummary[]>(failed ? [] : CLIENTS);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<RosterStatus>('all');
  const addClient = useAddClient({ setClients });
  return (
    <ClientListView
      animKey={0} clients={clients} loading={false} loadFailed={failed} onRetry={vi.fn()}
      searchQuery={searchQuery} setSearchQuery={setSearchQuery}
      filterStatus={filterStatus} setFilterStatus={setFilterStatus}
      openClient={vi.fn()} addClient={addClient}
    />
  );
}

afterEach(cleanup);

describe('ClientListView — фильтры', () => {
  it('«Внимание» — молчащие с аккаунтом; «Без приложения» — карточки без аккаунта; число на вкладке', async () => {
    render(<Host />);
    expect((await screen.findByRole('tab', { name: /^Внимание/ })).textContent).toBe('Внимание1');
    fireEvent.click(screen.getByRole('tab', { name: /^Внимание/ }));
    expect(screen.getByText('Тихий')).toBeTruthy();
    expect(screen.queryByText('Отмечалась')).toBeNull();
    expect(screen.queryByText('Без бота')).toBeNull();
    fireEvent.click(screen.getByRole('tab', { name: /^Без приложения/ }));
    expect(screen.getByText('Без бота')).toBeTruthy();
    expect(screen.queryByText('Тихий')).toBeNull();
  });


  it('список не загрузился — ни поиска, ни вкладок с нулями: только сбой и «Повторить»', () => {
    render(<Host failed />);
    expect(screen.getByText(/Клиенты не загрузились/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Повторить' })).toBeTruthy();
    expect(screen.queryByRole('tab')).toBeNull();
    expect(screen.queryByLabelText('Найти клиента')).toBeNull();
  });
});
