// @vitest-environment jsdom
// Шов вкладки «План работы»: ответ GET /api/therapy/plan/:id → пункты по рубрикам; пустой план — приглашение.
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { PlanItem } from '../../../../../shared/src/therapy/plan/planItem';
import type { TherapyClientSummary } from '../../../api';

const h = vi.hoisted(() => ({
  getTherapyPlan: vi.fn(), createPlanItems: vi.fn(), updatePlanItem: vi.fn(), deletePlanItem: vi.fn(), reorderPlan: vi.fn(), trackEvent: vi.fn(),
  getPlanWork: vi.fn(() => Promise.resolve({ entries: [] as unknown[] })),
  getGuideMarks: () => Promise.resolve({ marks: [] }),
  createTherapyPath: vi.fn(), getPathTemplates: () => Promise.resolve({ templates: [] }),
  getTherapyPath: vi.fn(() => Promise.resolve({ path: null as unknown })),
}));
vi.mock('../../../api', () => ({ api: h, reportClientError: vi.fn() }));
vi.mock('../../../../../shared/src/therapy/conceptGraph/guideLoader', () => ({ useGuide: () => null }));
// Лист «Новое задание» — кнопкой: шов вкладки — что она делает с созданным заданием.
vi.mock('../../TaskCreateSheet', () => ({
  TaskCreateSheet: (p: { defaultText?: string; onCreated: (t: { id: number }) => void; onClose: () => void }) => (
    <button onClick={() => { p.onCreated({ id: 40 }); p.onClose(); }}>создать задание: {p.defaultText}</button>
  ),
}));

import { ClientPlanTab } from './ClientPlanTab';
import { makeClientDetail } from '../clientDetail.test-helpers';

const item = (over: Partial<PlanItem>): PlanItem => ({
  id: 1, rubric: 'custom', text: 'пункт', status: 'planned', position: 0,
  sourceAddress: null, source: null, taskId: null, phaseId: null, createdAt: '2026-11-17T00:00:00.000Z', updatedAt: '2026-11-17T00:00:00.000Z', ...over,
});
const client = { telegramId: 7, urlCode: 'aaaaaaah', name: 'Анна' } as unknown as TherapyClientSummary;
const patchConcept = vi.fn();
const detail = makeClientDetail({ localConcept: { goals: 'Меньше срывов' }, patchConcept });
const renderTab = () => render(<MemoryRouter><ClientPlanTab selectedClient={client} detail={detail} /></MemoryRouter>);

beforeEach(() => { vi.clearAllMocks(); h.getPlanWork.mockResolvedValue({ entries: [] }); });

/** Заголовки рубрик: разделы «Подсказки», «Цель терапии» и «Что делали на сессиях» — не рубрики. */
const rubrics = () => screen.getAllByRole('heading', { level: 3 }).map((n) => n.textContent)
  .filter((t) => !['Подсказки', 'Цель терапии', 'Что делали на сессиях'].includes(t ?? ''));

describe('ClientPlanTab', () => {
  it('пункты встают по рубрикам; тап по статусу шлёт следующий; цель правится полем концептуализации', async () => {
    h.getTherapyPlan.mockResolvedValue([
      item({ id: 1, rubric: 'custom', text: 'Свой пункт', position: 0 }),
      item({ id: 2, rubric: 'between', text: 'Дневник режима', position: 1, status: 'active' }),
      item({ id: 3, rubric: 'between', text: 'Письмо', position: 2, taskId: 40, status: 'done' }),
    ]);
    h.updatePlanItem.mockResolvedValue(item({ id: 1, rubric: 'custom', text: 'Свой пункт', status: 'active' }));
    renderTab();
    await screen.findByText('Дневник режима');
    expect(h.getTherapyPlan).toHaveBeenCalledWith('aaaaaaah');
    expect(rubrics()).toEqual(['Между сессиями', 'Своё']);
    // «Дать заданием» — только у невыданного пункта «Между сессиями»; выданный помечен.
    expect(screen.getAllByText('Дать заданием')).toHaveLength(1);
    expect(screen.getByText('выдано заданием')).toBeTruthy();
    expect(screen.queryByText('В плане пока пусто')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /Статус: намечено/ }));
    expect(screen.getAllByRole('menuitemradio')).toHaveLength(5);
    fireEvent.click(screen.getByRole('menuitemradio', { name: /в работе/ }));
    await waitFor(() => expect(h.updatePlanItem).toHaveBeenCalledWith(1, { status: 'active' }));
    await waitFor(() => expect(h.trackEvent).toHaveBeenCalledWith('therapy_plan_item_status', { status: 'active', inPhase: false }));

    fireEvent.change(screen.getByDisplayValue('Меньше срывов'), { target: { value: 'Меньше срывов и больше опоры' } });
    expect(patchConcept).toHaveBeenCalledWith({ goals: 'Меньше срывов и больше опоры' });
    expect(screen.getByText('из концептуализации →')).toBeTruthy(); // цель заполнена — ссылка есть
  });

  it('пустой план: приглашение и «+ Свой пункт» — новый пункт уходит в рубрику «Своё» и встаёт в список', async () => {
    h.getTherapyPlan.mockResolvedValue([]);
    h.createPlanItems.mockResolvedValue({ items: [item({ id: 5, text: 'Работа со стулом' })] });
    renderTab();
    await screen.findByText('В плане пока пусто');
    fireEvent.click(screen.getByText('+ Свой пункт'));
    const save = screen.getByText('Сохранить') as HTMLButtonElement;
    expect(save.disabled).toBe(true); // пустой текст не сохраняется
    fireEvent.change(screen.getByLabelText('Текст пункта'), { target: { value: '  Работа со стулом ' } });
    fireEvent.click(save);
    await screen.findByText('Работа со стулом');
    expect(h.createPlanItems).toHaveBeenCalledWith({ clientIds: ['aaaaaaah'], rubric: 'custom', text: 'Работа со стулом' });
    expect(h.trackEvent).toHaveBeenCalledWith('therapy_plan_item_added', { rubric: 'custom', fromGuide: false });
    expect(screen.queryByText('В плане пока пусто')).toBeNull();
  });

  it('«Собрать путь» есть и на пустом плане, и рядом с пунктами; собранный путь сразу открыт', async () => {
    h.getTherapyPlan.mockResolvedValue([]);
    h.createTherapyPath.mockResolvedValue({ path: {
      id: 1, startDate: '2026-12-01', templateId: null, shownToClient: false, createdAt: '', updatedAt: '',
      phases: [{ id: 3, position: 0, name: 'Оценка', goal: null, weeks: 4, templatePhaseId: null, startedAt: null, endedAt: null, criteriaDone: [], note: null }],
    } });
    const { unmount } = renderTab();
    fireEvent.click(await screen.findByRole('button', { name: 'Собрать путь' }));
    fireEvent.click(screen.getByRole('button', { name: 'Собрать' }));
    await screen.findByRole('button', { name: /Фаза 1 · впереди/ });
    unmount();
    h.getTherapyPlan.mockResolvedValue([item({ text: 'Один пункт' })]);
    renderTab();
    await screen.findByText('Один пункт');
    expect(await screen.findByRole('button', { name: 'Собрать путь' })).toBeTruthy();
  });

  it('пустой план с путём и адресом «по каналам» — всё равно фазы: переключателя тут нет', async () => {
    h.getTherapyPlan.mockResolvedValue([]);
    h.getTherapyPath.mockResolvedValueOnce({ path: { id: 1, startDate: '2026-12-01', templateId: null, shownToClient: false, createdAt: '', updatedAt: '', phases: [] } });
    render(<MemoryRouter initialEntries={['/?layout=channels']}><ClientPlanTab selectedClient={client} detail={detail} /></MemoryRouter>);
    await screen.findByText('В пути пока нет фаз.');
    expect(screen.queryByText('В плане пока пусто')).toBeNull();
  });

  it('план не загрузился — не «пусто», а сообщение с «Повторить»', async () => {
    h.getTherapyPlan.mockRejectedValueOnce(new Error('net')).mockResolvedValueOnce([]);
    renderTab();
    fireEvent.click(await screen.findByText('Повторить'));
    await screen.findByText('В плане пока пусто');
    expect(h.getTherapyPlan).toHaveBeenCalledTimes(2);
  });

  it('«Дать заданием»: созданное задание запоминается в пункте; отметка не дошла — «Повторить» шлёт только её', async () => {
    const between = item({ id: 2, rubric: 'between', text: 'Дневник режима' });
    h.getTherapyPlan.mockResolvedValue([between]);
    h.updatePlanItem.mockRejectedValueOnce(new Error('net')).mockResolvedValueOnce({ ...between, taskId: 40 });
    renderTab();
    fireEvent.click(await screen.findByText('Дать заданием'));
    fireEvent.click(screen.getByText('создать задание: Дневник режима'));
    await screen.findByText('Задание создано, но не отметилось в плане');
    expect(h.updatePlanItem).toHaveBeenLastCalledWith(2, { taskId: 40 });
    expect(screen.queryByText('Дать заданием')).toBeNull(); // второе задание не создать
    fireEvent.click(screen.getByText('Повторить'));
    await screen.findByText('выдано заданием');
    expect(h.updatePlanItem).toHaveBeenCalledTimes(2);
    expect(screen.queryByText('Задание создано, но не отметилось в плане')).toBeNull();
    expect(detail.onTaskAssigned).toHaveBeenCalledTimes(1);
  });

  it('отказ смены статуса возвращает прежний статус и показывает ошибку', async () => {
    h.getTherapyPlan.mockResolvedValue([item({ id: 1, text: 'Свой пункт' })]);
    h.updatePlanItem.mockRejectedValue(new Error('net'));
    renderTab();
    fireEvent.click(await screen.findByRole('button', { name: /Статус: намечено/ }));
    fireEvent.click(screen.getByRole('menuitemradio', { name: /отложено/ }));
    await screen.findByText('Не удалось сохранить пункт');
    expect(screen.getByRole('button', { name: /Статус: намечено/ })).toBeTruthy();
    expect(h.trackEvent).not.toHaveBeenCalled();
  });

  it('удаление — через подтверждение; пункт уходит из списка', async () => {
    h.getTherapyPlan.mockResolvedValue([item({ id: 1, text: 'Свой пункт' }), item({ id: 2, text: 'Второй', position: 1 })]);
    h.deletePlanItem.mockResolvedValue(undefined);
    renderTab();
    await screen.findByText('Свой пункт');
    fireEvent.click(screen.getByRole('button', { name: 'Действия с пунктом «Свой пункт»' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Удалить пункт' }));
    expect(h.deletePlanItem).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Удалить' }));
    await waitFor(() => expect(screen.queryByText('Свой пункт')).toBeNull());
    expect(h.deletePlanItem).toHaveBeenCalledWith(1);
    expect(screen.getByText('Второй')).toBeTruthy();
  });

  it('«Опустить ниже» шлёт полный список id в новом порядке и переставляет пункты; один пункт в рубрике — без стрелок', async () => {
    const plan = [
      item({ id: 1, text: 'Первый', position: 0 }), item({ id: 2, text: 'Второй', position: 1 }),
      item({ id: 3, rubric: 'between', text: 'Дневник режима', position: 2 }),
    ];
    h.getTherapyPlan.mockResolvedValue(plan);
    h.reorderPlan.mockResolvedValue({ ok: true });
    renderTab();
    await screen.findByText('Первый');
    const texts = () => Array.from(document.querySelectorAll('.pl-text')).map((n) => n.textContent);
    const down = screen.getAllByRole('button', { name: 'Опустить ниже' }) as HTMLButtonElement[];
    expect(down).toHaveLength(2); // у одинокого пункта «Между сессиями» стрелок нет
    expect(down[1].disabled).toBe(true); // край рубрики
    fireEvent.click(down[0]);
    expect(texts()).toEqual(['Дневник режима', 'Второй', 'Первый']);
    await waitFor(() => expect(h.reorderPlan).toHaveBeenCalledWith('aaaaaaah', [3, 2, 1]));
  });

  it('отказ перестановки: ошибка видна, план перечитывается с сервера', async () => {
    h.getTherapyPlan.mockResolvedValue([item({ id: 1, text: 'Первый' }), item({ id: 2, text: 'Второй', position: 1 })]);
    h.reorderPlan.mockRejectedValue(new Error('Plan items mismatch'));
    renderTab();
    await screen.findByText('Первый');
    fireEvent.click(screen.getAllByRole('button', { name: 'Поднять выше' })[1]);
    await screen.findByText('Не удалось переставить пункт');
    expect(h.getTherapyPlan).toHaveBeenCalledTimes(2);
    await waitFor(() => expect(Array.from(document.querySelectorAll('.pl-text')).map((n) => n.textContent)).toEqual(['Первый', 'Второй']));
  });

  it('раскладка: есть путь — «По фазам», пункт стоит в своей фазе; «По каналам» — рубрики, как раньше', async () => {
    h.getTherapyPlan.mockResolvedValue([item({ id: 1, text: 'Карта режимов', phaseId: 11 }), item({ id: 2, rubric: 'between', text: 'Дневник', position: 1 })]);
    h.getTherapyPath.mockResolvedValueOnce({ path: {
      id: 1, startDate: '2026-11-02', templateId: null, createdAt: '', updatedAt: '',
      phases: [{ id: 11, position: 0, name: 'Оценка', goal: null, weeks: 6, templatePhaseId: null, startedAt: '2026-11-02', endedAt: null, criteriaDone: [], note: null }],
    } });
    renderTab();
    await screen.findByText('Оценка');
    expect(screen.getByRole('tab', { name: 'По фазам' }).getAttribute('aria-selected')).toBe('true');
    expect(screen.getByText('Без фазы')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Опустить ниже' })).toBeNull();
    fireEvent.click(screen.getByRole('tab', { name: 'По каналам' }));
    expect(rubrics()).toEqual(['Между сессиями', 'Своё']);
  });

  it('шов «итоги → план»: ответ plan-work даёт строку «работали …», тап открывает последнюю запись', async () => {
    h.getTherapyPlan.mockResolvedValue([item({ id: 1, text: 'Диалог на стульях' }), item({ id: 2, text: 'Без записей', position: 1 })]);
    h.getPlanWork.mockResolvedValue({ entries: [
      { noteId: 31, date: '2026-11-12', planItemIds: [1] }, { noteId: 20, date: '2026-10-29', planItemIds: [1] },
    ] });
    const onOpenSession = vi.fn();
    render(<MemoryRouter><ClientPlanTab selectedClient={client} detail={detail} onOpenSession={onOpenSession} /></MemoryRouter>);
    // строка под пунктом и тот же итог в разделе «Что делали на сессиях»
    const line = await screen.findByRole('button', { name: 'работали 2 раза, последний — 12 ноября' });
    const side = screen.getByRole('button', { name: /Диалог на стульях\s*работали 2 раза/ });
    expect(screen.getAllByText(/работали/)).toHaveLength(2);
    fireEvent.click(line);
    expect(onOpenSession).toHaveBeenCalledWith(31);
    onOpenSession.mockClear();
    fireEvent.click(side);
    expect(onOpenSession).toHaveBeenCalledWith(31);
  });

  it('пути нет — по умолчанию «По каналам»', async () => {
    h.getTherapyPlan.mockResolvedValue([item({ id: 1, text: 'Свой пункт' })]);
    renderTab();
    await screen.findByText('Свой пункт');
    expect(screen.getByRole('tab', { name: 'По каналам' }).getAttribute('aria-selected')).toBe('true');
  });
});
