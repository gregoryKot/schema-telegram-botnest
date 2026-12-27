// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { useState, type ReactNode } from 'react';
import { useClientTabRoute } from './useClientTabRoute';
import type { ClientTab } from './clientSheetTypes';

const client = { telegramId: '1', urlCode: 'abcdefgh' } as never;

function useBoth() {
  const [clientTab, setClientTab] = useState<ClientTab>('plan');
  useClientTabRoute({
    view: 'client', openClientRef: 'abcdefgh',
    detail: { selectedClient: client, clientTab, setClientTab },
  });
  return { setClientTab, loc: useLocation() };
}
const wrap = ({ children }: { children: ReactNode }) => (
  <MemoryRouter initialEntries={['/cabinet/abcdefgh/plan?layout=phases']}>{children}</MemoryRouter>
);

describe('useClientTabRoute: старый адрес с раскладкой плана', () => {
  it('?layout=phases не мешает: вкладки меняются, параметр не переезжает', () => {
    const { result } = renderHook(useBoth, { wrapper: wrap });
    act(() => result.current.setClientTab('concept'));
    expect(result.current.loc.pathname).toBe('/cabinet/abcdefgh/concept');
    act(() => result.current.setClientTab('plan'));
    expect(result.current.loc.pathname).toBe('/cabinet/abcdefgh/plan');
    expect(result.current.loc.search).toBe('');
  });
});

describe('useClientTabRoute: раздела у клиента нет', () => {
  const virtual = { telegramId: '-1', urlCode: 'abcdefgh', offline: true } as never;
  const at = (path: string, tab: ClientTab, loading: boolean, diary: unknown[] = []) => renderHook(() => {
    const [clientTab, setClientTab] = useState<ClientTab>(tab);
    useClientTabRoute({
      view: 'client', openClientRef: 'abcdefgh',
      detail: { selectedClient: virtual, clientTab, setClientTab, tabLoading: loading, loadFailed: false, clientDiary: diary as never },
    });
    return { clientTab, path: useLocation().pathname };
  }, { wrapper: ({ children }: { children: ReactNode }) => <MemoryRouter initialEntries={[path]}>{children}</MemoryRouter> });

  it('без аккаунта /schemas ведёт на концептуализацию, /notes — на «Обзор»', () => {
    expect(at('/cabinet/abcdefgh/schemas', 'ysq', false).result.current).toEqual({ clientTab: 'concept', path: '/cabinet/abcdefgh/concept' });
    expect(at('/cabinet/abcdefgh/notes', 'client_notes', false).result.current).toEqual({ clientTab: 'overview', path: '/cabinet/abcdefgh' });
  });

  it('пока карточка грузится и когда записи есть — адрес остаётся', () => {
    expect(at('/cabinet/abcdefgh/notes', 'client_notes', true).result.current.clientTab).toBe('client_notes');
    expect(at('/cabinet/abcdefgh/notes', 'client_notes', false, [{}]).result.current.clientTab).toBe('client_notes');
  });
});
