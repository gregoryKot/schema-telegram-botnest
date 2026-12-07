// @vitest-environment jsdom
// Открытие карточки по адресу с объектом (clientObjectParam): запись сессии и пункт плана.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, cleanup, fireEvent, waitFor, renderHook } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import type { ReactNode } from 'react';
import { SessionArchive } from './SessionArchive';
import { usePlanItemFocus } from './plan/usePlanItemFocus';
import { api } from '../../api';
import type { TherapistNote } from '../../api';
import type { PlanItem } from '../../../../shared/src/therapy/plan/planItem';

vi.mock('../../api', () => ({ api: { getTherapistNote: vi.fn(), listCustomModes: vi.fn(), getSessionPlanTitles: vi.fn() }, reportClientError: vi.fn() }));
vi.mock('./useSessionPlanTitles', () => ({ useSessionPlanTitles: () => new Map([[5, 'Пункт пять']]) }));

afterEach(cleanup);
Element.prototype.scrollIntoView = vi.fn();

function Probe() { const l = useLocation(); return <output data-testid="loc">{l.pathname + l.search}</output>; }
const href = () => screen.getByTestId('loc').textContent;
const at = (url: string) => ({ children }: { children: ReactNode }) => (
  <MemoryRouter initialEntries={[url]}>{children}<Probe /></MemoryRouter>
);

const notes = [1, 2, 3].map((id) => ({
  id, therapistId: '1', clientId: '2', date: `2026-01-0${id}`, text: `заметка ${id}`, createdAt: '2026-01-01T00:00:00.000Z',
  planItemIds: id === 1 ? [5] : [],
})) as unknown as TherapistNote[];
const archive = (url: string, onOpenPlan?: () => void) => render(
  <SessionArchive page={{ notes, total: 3 }} removeNote={vi.fn()} clientId={42} onOpenPlan={onOpenPlan} />, { wrapper: at(url) },
);

describe('запись сессии по адресу', () => {
  it('?session=1 — запись раскрыта и подсвечена; свернул — параметр снят, раскрыл — вернулся', () => {
    const { container } = archive('/cabinet/abcdefgh/sessions?session=1');
    const focus = container.querySelector('.tsd-fold--focus')!;
    expect(focus.textContent).toContain('заметка 1');
    fireEvent.click(focus.querySelector('button')!);
    expect(href()).toBe('/cabinet/abcdefgh/sessions');
    fireEvent.click(container.querySelector('.tsd-fold--focus button')!);
    expect(href()).toBe('/cabinet/abcdefgh/sessions?session=1');
  });

  it('записи нет (404) — просто вкладка, без ошибки, параметр снят', async () => {
    vi.mocked(api.getTherapistNote).mockRejectedValue(Object.assign(new Error('nf'), { status: 404 }));
    const { container } = archive('/cabinet/abcdefgh/sessions?session=777');
    await waitFor(() => expect(href()).toBe('/cabinet/abcdefgh/sessions'));
    expect(screen.queryByText('Запись не загрузилась.')).toBeNull();
    expect(container.querySelector('.tsd-fold--focus')).toBeNull();
  });

  it('«Из плана» ведёт на вкладку плана с пунктом в адресе', () => {
    const onOpenPlan = vi.fn();
    archive('/cabinet/abcdefgh/sessions?session=1', onOpenPlan);
    fireEvent.click(screen.getByText(/Из плана: Пункт пять/));
    expect(href()).toBe('/cabinet/abcdefgh/plan?item=5');
    expect(onOpenPlan).toHaveBeenCalledTimes(1);
  });
});

describe('пункт плана по адресу', () => {
  const items = [{ id: 5 }, { id: 6 }] as PlanItem[];
  it('?item=6 — пункт найден и подсвечен', () => {
    const { result } = renderHook(() => usePlanItemFocus(items), { wrapper: at('/cabinet/abcdefgh/plan?item=6') });
    expect(result.current).toBe(6);
  });
  it('пока план грузится — без подсветки, параметр на месте; пункта нет — параметр снят', () => {
    const { result, rerender } = renderHook(({ list }) => usePlanItemFocus(list), {
      wrapper: at('/cabinet/abcdefgh/plan?layout=phases&item=99'), initialProps: { list: null as PlanItem[] | null },
    });
    expect(result.current).toBeNull();
    expect(href()).toBe('/cabinet/abcdefgh/plan?layout=phases&item=99');
    rerender({ list: items });
    expect(result.current).toBeNull();
    expect(href()).toBe('/cabinet/abcdefgh/plan?layout=phases');
  });
});
