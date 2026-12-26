// @vitest-environment jsdom
// ⌘K с карточки клиента: переход в «Справочник» несёт клиента, и лист открывается с ним.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, renderHook, screen, act } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';

vi.mock('../../api', () => ({
  api: {
    trackEvent: vi.fn(),
    getConceptIndex: vi.fn().mockResolvedValue({ clients: [] }),
    getTherapyClients: vi.fn().mockResolvedValue([{ telegramId: 7, name: 'Анна', urlCode: 'abcdefgh' }]),
    getGuideMarks: vi.fn().mockResolvedValue({ marks: [] }),
    getTherapyPlan: vi.fn().mockResolvedValue([]),
  },
}));
vi.mock('../../auth/authContext', () => ({ useAuth: () => ({ logout: vi.fn() }) }));

import { GuideReference } from './GuideReference';
import { guideSheetState } from './guideSheetRoute';
import { usePaletteActions } from '../../components/commandPalette/usePaletteActions';

const MODE = { kind: 'mode' as const, id: 'vulnerable_child' };
const SLOW = { timeout: 8000 };

beforeEach(() => { localStorage.clear(); sessionStorage.clear(); });

describe('клиент из ⌘K', () => {
  it('с карточки клиента в состоянии маршрута есть код, с других адресов нет', () => {
    expect(guideSheetState(MODE, '/cabinet/abcdefgh/plan').guideSheet.client).toBe('abcdefgh');
    for (const from of ['/cabinet', '/cabinet/guide', '/cabinet/patterns', '/today', '']) {
      expect(guideSheetState(MODE, from).guideSheet).toEqual(MODE);
    }
  });

  it('строка палитры берёт клиента из адреса открытой карточки', () => {
    const { result } = renderHook(() => ({
      actions: usePaletteActions({ onNavigate: vi.fn(), clients: [], guide: null, setQuery: vi.fn(), inputRef: { current: null } }),
      location: useLocation(),
    }), { wrapper: ({ children }) => <MemoryRouter initialEntries={['/cabinet/abcdefgh']}>{children}</MemoryRouter> });
    act(() => result.current.actions.run.guideSheet(MODE));
    expect(result.current.location.state).toEqual({ guideSheet: { ...MODE, client: 'abcdefgh' } });
  });

  it('лист открывается с этим клиентом, даже без записей случая', async () => {
    render(
      <MemoryRouter initialEntries={[{ pathname: '/cabinet/guide', state: guideSheetState(MODE, '/cabinet/abcdefgh') }]}>
        <GuideReference onRetry={() => {}} />
      </MemoryRouter>,
    );
    expect((await screen.findAllByText(/Для клиента/, undefined, SLOW)).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Анна/).length).toBeGreaterThan(0);
  });
});
