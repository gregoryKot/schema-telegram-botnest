// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { useEffect, useState } from 'react';
import { act, cleanup, render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation, useNavigate, useNavigationType } from 'react-router-dom';
import { useHistorySheet } from '../../../hooks/useHistorySheet';
import { sheetStackOf } from '../../../hooks/historySheetStack';
import type { PlanDraft } from '../guide/guidePlan';
import { PlanAddSheet } from './PlanAddSheet';
import { PLAN_RUBRIC_LABEL } from '../../../../../shared/src/therapy/plan/planItem';

const h = vi.hoisted(() => ({
  createPlanItems: vi.fn(),
  deletePlanItem: vi.fn(),
  getTherapyPlan: vi.fn(),
  getTherapyClients: vi.fn(),
  getTherapyPath: vi.fn(),
  trackEvent: vi.fn(),
}));
vi.mock('../../../api', () => ({ api: h, reportClientError: vi.fn() }));

const draft: PlanDraft = {
  rubric: 'cognitive', field: 'cognitive', label: 'Когнитивные (через понимание)',
  parts: ['Оценить риск [Арнтц, 5.1.1].', 'Потом — за и против.'],
  sourceAddress: 'mode:bully_attack/cognitive',
};
const show = (clientId?: string, onAdded?: () => void) =>
  render(<MemoryRouter><PlanAddSheet draft={draft} clientId={clientId} onAdded={onAdded} onClose={() => {}} /></MemoryRouter>);
const add = () => fireEvent.click(screen.getByRole('button', { name: 'Добавить в план' }));

beforeEach(() => {
  vi.clearAllMocks();
  h.createPlanItems.mockResolvedValue({ items: [] });
  h.getTherapyPath.mockResolvedValue({ path: null });
  h.getTherapyPlan.mockResolvedValue([]);
  h.deletePlanItem.mockResolvedValue(undefined);
  h.getTherapyClients.mockResolvedValue([
    { telegramId: 11, urlCode: 'aaaaaabb', name: 'Анна', clientAlias: null },
    { telegramId: 12, urlCode: 'aaaaaabc', name: 'Борис', clientAlias: null },
  ]);
});

describe('PlanAddSheet — «В план» из справочника', () => {
  it('клиент известен: списка клиентов нет, каждая часть уходит отдельным пунктом со статьёй-источником', async () => {
    const onAdded = vi.fn();
    show('aaaaaaah', onAdded);
    expect(screen.queryByText('Кому в план')).toBeNull();
    expect(h.getTherapyClients).not.toHaveBeenCalled();
    add();
    await waitFor(() => expect(screen.getByText('Добавлено в план')).toBeTruthy());
    expect(h.createPlanItems.mock.calls.map((c) => c[0])).toEqual([
      { clientIds: ['aaaaaaah'], rubric: 'cognitive', text: 'Оценить риск [Арнтц, 5.1.1].', sourceAddress: draft.sourceAddress },
      { clientIds: ['aaaaaaah'], rubric: 'cognitive', text: 'Потом — за и против.', sourceAddress: draft.sourceAddress },
    ]);
    expect(h.trackEvent).toHaveBeenCalledWith('therapy_plan_item_added', { rubric: 'cognitive', fromGuide: true, sourceKind: 'mode' });
    expect(onAdded).toHaveBeenCalled();
  });

  it('подтверждение называет клиента; «Открыть план» закрывает лист и ведёт в его «План работы»', async () => {
    h.getTherapyClients.mockResolvedValue([{ telegramId: 11, name: 'Анна', clientAlias: null, urlCode: 'abcdefgh' }]);
    const onClose = vi.fn();
    const Where = () => { const l = useLocation(); return <span data-testid="where">{l.pathname}|{useNavigationType()}|{sheetStackOf(l.state).length}</span>; };
    render(<MemoryRouter><PlanAddSheet draft={draft} clientId="abcdefgh" onClose={onClose} /><Where /></MemoryRouter>);
    add();
    expect(await screen.findByText('Добавлено в план: Анна')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Открыть план' }));
    await waitFor(() => expect(screen.getByTestId('where').textContent).toBe('/cabinet/abcdefgh/plan|PUSH|0'));
    expect(onClose).toHaveBeenCalled();
  });

  it('стек из двух листов-родителей: «Открыть план» снимает все листы, один «Назад» — туда, откуда открыт первый', async () => {
    h.getTherapyClients.mockResolvedValue([{ telegramId: 11, name: 'Анна', clientAlias: null, urlCode: 'abcdefgh' }]);
    const nav: { back: () => void } = { back: () => {} };
    const Where = () => {
      const l = useLocation(), navigate = useNavigate();
      useEffect(() => { nav.back = () => navigate(-1); });
      return <span data-testid="where">{l.pathname}|{sheetStackOf(l.state).length}</span>;
    };
    // Листы открываются по очереди, как в справочнике: статья → связанная статья → «В план».
    const Sheet = ({ depth }: { depth: number }) => {
      useHistorySheet(() => {});
      const [open, setOpen] = useState(false);
      useEffect(() => { const t = setTimeout(() => setOpen(true), 30); return () => clearTimeout(t); }, []);
      if (!open) return null;
      return depth > 1 ? <Sheet depth={depth - 1} /> : <PlanAddSheet draft={draft} clientId="abcdefgh" onClose={() => {}} />;
    };
    let opened = false; // по возвращении на /guide листы заново не открываются
    const Page = () => { const [first] = useState(() => !opened); opened = true; return first ? <Sheet depth={2} /> : <span>GUIDE</span>; };
    render(<MemoryRouter initialEntries={['/guide']}><Routes><Route path="/guide" element={<Page />} /><Route path="*" element={null} /></Routes><Where /></MemoryRouter>);
    fireEvent.click(await screen.findByRole('button', { name: 'Добавить в план' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Открыть план' }));
    await waitFor(() => expect(screen.getByTestId('where').textContent).toBe('/cabinet/abcdefgh/plan|0'));
    act(() => nav.back());
    await waitFor(() => expect(screen.getByTestId('where').textContent).toBe('/guide|0'));
    expect(screen.getByText('GUIDE')).toBeTruthy();
  });

  it('снятая галочка убирает часть: уходит только отмеченная', async () => {
    show('aaaaaaah');
    fireEvent.click(screen.getByLabelText('Оценить риск [Арнтц, 5.1.1].'));
    expect(screen.queryByLabelText('Текст пункта')).toBeNull();
    add();
    await waitFor(() => expect(h.createPlanItems).toHaveBeenCalledTimes(1));
    expect(h.createPlanItems).toHaveBeenCalledWith(expect.objectContaining({ text: 'Потом — за и против.' }));
  });

  it('все галочки сняты: кнопка закрыта', () => {
    show('aaaaaaah');
    fireEvent.click(screen.getByLabelText('Оценить риск [Арнтц, 5.1.1].'));
    fireEvent.click(screen.getByLabelText('Потом — за и против.'));
    expect((screen.getByRole('button', { name: 'Добавить в план' }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('сбой на второй части: первая осталась, итог с числом недобавленных и «Отменить» для добавленного', async () => {
    h.createPlanItems.mockResolvedValueOnce({ items: [{ id: 41 }] }).mockRejectedValueOnce(new Error('boom'));
    show('aaaaaaah');
    add();
    expect((await screen.findByRole('alert')).textContent).toMatch(/Не удалось добавить 1 из 2/);
    fireEvent.click(screen.getByRole('button', { name: 'Отменить' }));
    await waitFor(() => expect(h.deletePlanItem).toHaveBeenCalledWith(41));
  });

  it('общий справочник: без выбранного клиента кнопка закрыта, выбранным — по пункту', async () => {
    show();
    await waitFor(() => expect(screen.getByLabelText('Анна')).toBeTruthy());
    expect((screen.getByRole('button', { name: 'Добавить в план' }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(screen.getByLabelText('Анна'));
    fireEvent.click(screen.getByLabelText('Борис'));
    add();
    await waitFor(() => expect(h.createPlanItems).toHaveBeenCalledWith(expect.objectContaining({ clientIds: ['aaaaaabb', 'aaaaaabc'] })));
  });

  it('отказ сервера: ошибка видна, лист остаётся с текстом', async () => {
    h.createPlanItems.mockRejectedValue(new Error('boom'));
    show('aaaaaaah');
    add();
    await waitFor(() => expect(screen.getByRole('alert').textContent).toBe('Не удалось добавить в план'));
    expect(h.trackEvent).not.toHaveBeenCalled();
    expect(screen.queryByText('Добавлено в план')).toBeNull();
  });

  it('рубрика подобрана по тексту: её видно и можно сменить; у готовой рубрики выбора нет', async () => {
    show('aaaaaaah');
    expect(screen.queryByLabelText('Рубрика плана')).toBeNull();
    cleanup();
    render(<MemoryRouter><PlanAddSheet draft={{ ...draft, pickRubric: true }} clientId="aaaaaaah" onClose={() => {}} /></MemoryRouter>);
    const group = screen.getByRole('radiogroup', { name: 'Рубрика плана' });
    expect(within(group).getByRole('radio', { checked: true }).textContent).toBe(PLAN_RUBRIC_LABEL.cognitive);
    fireEvent.click(within(group).getByRole('radio', { name: PLAN_RUBRIC_LABEL.behavioral }));
    add();
    await waitFor(() => expect(h.createPlanItems).toHaveBeenCalledWith(expect.objectContaining({ rubric: 'behavioral' })));
    expect(await screen.findByText(/в рубрике «Поведенческие \(в жизни\)»/)).toBeTruthy();
  });

  it('такая часть уже в плане: второй раз не добавляется, остальные — добавляются', async () => {
    const text = 'Оценить риск [Арнтц, 5.1.1].';
    h.getTherapyPlan.mockResolvedValue([{ id: 3, text, sourceAddress: draft.sourceAddress, source: null }]);
    show('aaaaaaah');
    expect(await screen.findByText(/Часть пунктов уже стоит/)).toBeTruthy();
    add();
    await waitFor(() => expect(h.createPlanItems).toHaveBeenCalledTimes(1));
    expect(h.createPlanItems).toHaveBeenCalledWith(expect.objectContaining({ text: 'Потом — за и против.' }));
  });

  it('обе части уже в плане: кнопка закрыта', async () => {
    h.getTherapyPlan.mockResolvedValue(draft.parts.map((text, id) => ({ id, text, sourceAddress: draft.sourceAddress, source: null })));
    show('aaaaaaah');
    expect(await screen.findByText(/уже стоит в плане/)).toBeTruthy();
    expect((screen.getByRole('button', { name: 'Добавить в план' }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('общий справочник: пункт уходит только тем, у кого его ещё нет', async () => {
    h.getTherapyPlan.mockImplementation((id: string) => Promise.resolve(id === 'aaaaaabb' ? draft.parts.map((text, n) => ({ id: n, text, sourceAddress: draft.sourceAddress, source: null })) : []));
    show();
    fireEvent.click(await screen.findByLabelText('Анна'));
    fireEvent.click(screen.getByLabelText('Борис'));
    expect(await screen.findByText(/у 1 из 2/)).toBeTruthy();
    add();
    await waitFor(() => expect(h.createPlanItems).toHaveBeenCalledTimes(2));
    expect(h.createPlanItems.mock.calls.every((c) => c[0].clientIds.join() === 'aaaaaabc')).toBe(true);
  });

  it('«Отменить» на итоге убирает добавленное и возвращает лист', async () => {
    h.createPlanItems.mockResolvedValueOnce({ items: [{ id: 41 }] }).mockResolvedValueOnce({ items: [{ id: 42 }] });
    const onAdded = vi.fn();
    show('aaaaaaah', onAdded);
    add();
    fireEvent.click(await screen.findByRole('button', { name: 'Отменить' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Добавить в план' })).toBeTruthy());
    expect(h.deletePlanItem.mock.calls.map((c) => c[0])).toEqual([41, 42]);
    expect(onAdded).toHaveBeenCalledTimes(2);
  });

  it('отмена убрала не всё: ошибка видна, повтор убирает только оставшееся', async () => {
    h.createPlanItems.mockResolvedValueOnce({ items: [{ id: 41 }] }).mockResolvedValueOnce({ items: [{ id: 42 }] });
    h.deletePlanItem.mockImplementation((id: number) => (id === 42 ? Promise.reject(new Error('boom')) : Promise.resolve()));
    show('aaaaaaah');
    add();
    fireEvent.click(await screen.findByRole('button', { name: 'Отменить' }));
    expect((await screen.findByRole('alert')).textContent).toMatch(/Не удалось отменить/);
    h.deletePlanItem.mockResolvedValue(undefined);
    h.deletePlanItem.mockClear();
    fireEvent.click(screen.getByRole('button', { name: 'Отменить' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Добавить в план' })).toBeTruthy());
    expect(h.deletePlanItem.mock.calls.map((c) => c[0])).toEqual([42]);
  });

  describe('фаза пути', () => {
    const phase = (id: number, position: number, name: string, over = {}) => ({
      id, position, name, goal: null, weeks: 4, templatePhaseId: null, startedAt: null, endedAt: null, criteriaDone: [], note: null, ...over,
    });
    const withPath = () => h.getTherapyPath.mockResolvedValue({ path: {
      id: 1, clientId: '7', startDate: '2026-11-02', templateId: null, createdAt: '', updatedAt: '',
      phases: [phase(5, 0, 'Оценка', { startedAt: '2026-11-02', endedAt: '2026-11-30' }), phase(6, 1, 'Связь', { startedAt: '2026-11-30' })],
    } });

    it('есть путь: предвыбрана текущая фаза и пункт уходит с ней; «Без фазы» снимает её', async () => {
      withPath();
      show('aaaaaaah');
      const select = (await screen.findByLabelText('Фаза пути')) as HTMLSelectElement;
      expect(select.value).toBe('6');
      add();
      await waitFor(() => expect(h.createPlanItems).toHaveBeenCalledWith(expect.objectContaining({ phaseId: 6 })));
    });

    it('«Без фазы»: phaseId не уходит', async () => {
      withPath();
      show('aaaaaaah');
      fireEvent.change(await screen.findByLabelText('Фаза пути'), { target: { value: '' } });
      add();
      await waitFor(() => expect(h.createPlanItems).toHaveBeenCalled());
      expect(h.createPlanItems.mock.calls[0][0]).not.toHaveProperty('phaseId');
    });

    it('пути нет или он не загрузился: выбора нет, пункт уходит как раньше', async () => {
      h.getTherapyPath.mockRejectedValue(new Error('boom'));
      show('aaaaaaah');
      add();
      await waitFor(() => expect(h.createPlanItems).toHaveBeenCalled());
      expect(screen.queryByLabelText('Фаза пути')).toBeNull();
      expect(h.createPlanItems.mock.calls[0][0]).not.toHaveProperty('phaseId');
    });
  });
});
