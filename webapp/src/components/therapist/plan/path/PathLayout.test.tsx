// @vitest-environment jsdom
// Шов раскладки «По фазам»: ответ GET /api/therapy/path → пустое состояние или лента; правки уходят ручками пути.
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { PathPhase, TherapyPath } from '../../../../../../shared/src/therapy/path/pathModel';
import { phaseDraftsFromTemplate } from '../../../../../../shared/src/therapy/path/pathPlan';
import { pathTemplate } from '../../../../../../shared/src/therapy/path/templates';
import { shiftCalendarDay } from '../../../../../../shared/src/utils/calendarDate';
import { todayStr } from '../../../../../../shared/src/utils/format';
import type { PlanItem } from '../../../../../../shared/src/therapy/plan/planItem';

const h = vi.hoisted(() => ({
  getTherapyPath: vi.fn(), createTherapyPath: vi.fn(), updatePathPhase: vi.fn(), advancePathPhase: vi.fn(),
  addPathPhase: vi.fn(), setTherapyPathStart: vi.fn(), deletePathPhase: vi.fn(), deleteTherapyPath: vi.fn(), reorderPathPhases: vi.fn(), trackEvent: vi.fn(),
}));
vi.mock('../../../../api', () => ({ api: h, reportClientError: vi.fn() }));

import type { PlanItems } from '../usePlanItems';
import { PathLayout } from './PathLayout';
import { usePath } from './usePath';

const phase = (over: Partial<PathPhase>): PathPhase => ({
  id: 1, position: 0, name: 'Оценка и концептуализация', goal: 'Понять схемы', weeks: 6, templatePhaseId: 'assessment',
  startedAt: null, endedAt: null, criteriaDone: [], note: null, ...over,
});
const path = (phases: PathPhase[]): TherapyPath => ({
  id: 1, clientId: '7', startDate: '2026-11-02', templateId: 'general', phases, createdAt: '', updatedAt: '',
});
const items: PlanItem[] = [];
const planReload = vi.fn();

function Harness() {
  const state = usePath(7);
  return <PathLayout path={state} plan={{ busyId: null, reload: planReload } as unknown as PlanItems} items={items} renderRow={(i) => <div key={i.id}>{i.text}</div>} />;
}
const renderLayout = () => render(<MemoryRouter><Harness /></MemoryRouter>);

beforeEach(() => { vi.clearAllMocks(); });

describe('PathLayout', () => {
  it('пути нет: объяснение и «Собрать путь»; лист собирает путь из общего шаблона с сегодняшним стартом', async () => {
    h.getTherapyPath.mockResolvedValue({ path: null });
    const created = path([phase({ id: 5 })]);
    h.createTherapyPath.mockResolvedValue({ path: created });
    renderLayout();
    fireEvent.click(await screen.findByRole('button', { name: 'Собрать путь' }));
    expect((screen.getByDisplayValue(todayStr()) as HTMLInputElement).type).toBe('date');
    fireEvent.click(screen.getByRole('button', { name: 'Собрать' }));
    const general = pathTemplate((ty) => ty, 'general')!;
    await waitFor(() => expect(h.createTherapyPath).toHaveBeenCalledWith(7, {
      startDate: todayStr(), templateId: 'general', phases: phaseDraftsFromTemplate(general),
    }));
    await screen.findByRole('heading', { name: 'Оценка и концептуализация' });
    expect(h.trackEvent).toHaveBeenCalledWith('therapy_path_created', { template: 'general' });
  });

  it('«Пустой путь» уходит без фаз и без шаблона', async () => {
    h.getTherapyPath.mockResolvedValue({ path: null });
    h.createTherapyPath.mockResolvedValue({ path: path([]) });
    renderLayout();
    fireEvent.click(await screen.findByRole('button', { name: 'Собрать путь' }));
    fireEvent.click(screen.getByRole('radio', { name: /Пустой путь/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Собрать' }));
    await waitFor(() => expect(h.createTherapyPath).toHaveBeenCalledWith(7, expect.objectContaining({ templateId: null, phases: [] })));
    await waitFor(() => expect(h.trackEvent).toHaveBeenCalledWith('therapy_path_created', { template: 'empty' }));
  });

  it('текущая фаза: отметка критерия шлёт criteriaDone, «Завершить и перейти» — advance сегодняшним днём', async () => {
    const current = path([phase({ id: 1, startedAt: '2026-11-02' }), phase({ id: 2, position: 1, name: 'Начало работы', templatePhaseId: null })]);
    h.getTherapyPath.mockResolvedValue({ path: current });
    h.updatePathPhase.mockResolvedValue({ path: current });
    h.advancePathPhase.mockResolvedValue({ path: current });
    renderLayout();
    await screen.findByText('мы здесь');
    expect(screen.getByText('отмечено 0 из 2')).toBeTruthy();
    fireEvent.click(screen.getByRole('checkbox', { name: 'Клиент согласен на курс' }));
    await waitFor(() => expect(h.updatePathPhase).toHaveBeenCalledWith(1, { criteriaDone: [1] }));
    fireEvent.click(screen.getByRole('button', { name: 'Завершить и перейти к следующей' }));
    await waitFor(() => expect(h.advancePathPhase).toHaveBeenCalledWith(1, todayStr()));
    await waitFor(() => expect(h.trackEvent.mock.calls).toEqual([
      ['therapy_path_phase_finished', { phase: 'assessment' }],
      ['therapy_path_phase_started', { phase: 'custom' }],
    ]));
  });

  it('лист-опора и ярлык «мы здесь» — только у текущей фазы, остальные блоки между линиями', async () => {
    const started = phase({ id: 2, position: 1, name: 'Начало работы', templatePhaseId: null, startedAt: '2026-11-02' });
    h.getTherapyPath.mockResolvedValue({ path: path([phase({ id: 1, startedAt: '2026-10-01', endedAt: '2026-11-01' }), started, phase({ id: 3, position: 2, name: 'Позже' })]) });
    const { container } = renderLayout();
    await screen.findByRole('heading', { name: 'Начало работы' });
    const cards = [...container.querySelectorAll('.ph-card')];
    expect(cards.map((c) => c.classList.contains('pp-leaf--anchor'))).toEqual([false, true, false]);
    expect(cards.map((c) => c.classList.contains('pp-block'))).toEqual([true, false, true]);
    expect(cards.map((c) => c.querySelector('.pp-tag')?.textContent ?? null)).toEqual(['пройдена', 'мы здесь', null]);
  });

  it('текущей нет — «Начать фазу» ставит startedAt; путь не загрузился — «Повторить»', async () => {
    const idle = path([phase({ id: 1 })]);
    h.getTherapyPath.mockRejectedValueOnce(new Error('net')).mockResolvedValue({ path: idle });
    h.updatePathPhase.mockResolvedValue({ path: idle });
    renderLayout();
    fireEvent.click(await screen.findByRole('button', { name: 'Повторить' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Начать фазу' }));
    await waitFor(() => expect(h.updatePathPhase).toHaveBeenCalledWith(1, { startedAt: todayStr() }));
    await waitFor(() => expect(h.trackEvent).toHaveBeenCalledWith('therapy_path_phase_started', { phase: 'assessment' }));
  });

  describe('правка фаз', () => {
    const two = path([phase({ id: 1, startedAt: '2026-11-02' }), phase({ id: 2, position: 1, name: 'Начало работы', goal: null, weeks: 8, templatePhaseId: null })]);
    beforeEach(() => { h.getTherapyPath.mockResolvedValue({ path: two }); });

    it('карандаш — форма фазы; новый срок уходит PATCH-ем вместе с названием и целью', async () => {
      h.updatePathPhase.mockResolvedValue({ path: two });
      renderLayout();
      fireEvent.click(await screen.findByRole('button', { name: 'Изменить фазу «Оценка и концептуализация»' }));
      fireEvent.change(screen.getByLabelText('Срок, недель (можно без срока)'), { target: { value: '9' } });
      fireEvent.click(screen.getByRole('button', { name: 'Сохранить' }));
      await waitFor(() => expect(h.updatePathPhase).toHaveBeenCalledWith(1, { name: 'Оценка и концептуализация', goal: 'Понять схемы', weeks: 9 }));
    });

    it('«Фазу ниже» шлёт весь порядок; удаление — через подтверждение', async () => {
      h.reorderPathPhases.mockResolvedValue({ path: two });
      h.deletePathPhase.mockResolvedValue({ path: path([two.phases[1]]) });
      renderLayout();
      fireEvent.click((await screen.findAllByRole('button', { name: 'Фазу ниже' }))[0]);
      await waitFor(() => expect(h.reorderPathPhases).toHaveBeenCalledWith(7, [2, 1]));
      fireEvent.click(screen.getByRole('button', { name: 'Удалить фазу «Оценка и концептуализация»' }));
      expect(h.deletePathPhase).not.toHaveBeenCalled();
      fireEvent.click(screen.getByRole('button', { name: 'Удалить' }));
      await waitFor(() => expect(h.deletePathPhase).toHaveBeenCalledWith(7, 1));
      await waitFor(() => expect(screen.queryByRole('heading', { name: 'Оценка и концептуализация' })).toBeNull());
    });

    it('«Добавить фазу» — своя фаза без шаблона', async () => {
      h.addPathPhase.mockResolvedValue({ path: two });
      renderLayout();
      fireEvent.click(await screen.findByRole('button', { name: '+ Добавить фазу' }));
      fireEvent.change(screen.getByLabelText(/Название/), { target: { value: ' Поддержка ' } });
      fireEvent.click(screen.getByRole('button', { name: 'Сохранить' }));
      await waitFor(() => expect(h.addPathPhase).toHaveBeenCalledWith(7, { name: 'Поддержка', goal: null, weeks: 4, templatePhaseId: null }));
    });
  });

  it('«Удалить путь»: только после подтверждения; дальше — пустое состояние и перечитанный план', async () => {
    h.getTherapyPath.mockResolvedValue({ path: path([phase({ id: 1 })]) });
    h.deleteTherapyPath.mockResolvedValue(undefined);
    renderLayout();
    fireEvent.click(await screen.findByRole('button', { name: 'Удалить путь' }));
    expect(screen.getByText(/Это нельзя отменить/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Отмена' }));
    expect(h.deleteTherapyPath).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Удалить путь' }));
    fireEvent.click(screen.getByRole('button', { name: 'Удалить' }));
    await waitFor(() => expect(h.deleteTherapyPath).toHaveBeenCalledWith(7));
    await screen.findByRole('button', { name: 'Собрать путь' });
    expect(planReload).toHaveBeenCalledTimes(1);
  });

  it('текущая фаза дольше плана: тихая строка и «Сдвинуть сроки» шлёт один PATCH с новым сроком', async () => {
    const start = shiftCalendarDay(todayStr(), -42);
    const late = { ...path([phase({ id: 5, weeks: 2, startedAt: start })]), startDate: start };
    h.getTherapyPath.mockResolvedValue({ path: late });
    h.updatePathPhase.mockResolvedValue({ path: late });
    renderLayout();
    expect((await screen.findByText(/закончилась 4 недели назад/)).textContent).toContain('сдвинуть сроки?');
    fireEvent.click(screen.getByRole('button', { name: 'Сдвинуть сроки' }));
    await waitFor(() => expect(h.updatePathPhase).toHaveBeenCalledWith(5, { weeks: 6 }));
    await waitFor(() => expect(h.trackEvent).toHaveBeenCalledWith('therapy_path_dates_shifted'));
  });
});
