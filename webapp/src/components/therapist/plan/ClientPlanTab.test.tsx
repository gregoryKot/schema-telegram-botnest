// @vitest-environment jsdom
// Шов вкладки «План работы»: план и путь из api → лист сессии; галочка, «×», «+ на сессию» — и тот же план после перечитывания.
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { PlanItem } from '../../../../../shared/src/therapy/plan/planItem';
import type { TherapyClientSummary } from '../../../api';

const h = vi.hoisted(() => ({
  getTherapyPlan: vi.fn(), createPlanItems: vi.fn(), updatePlanItem: vi.fn(), deletePlanItem: vi.fn(), trackEvent: vi.fn(),
  getPlanWork: vi.fn(() => Promise.resolve({ entries: [] as unknown[] })),
  getGuideMarks: () => Promise.resolve({ marks: [] }),
  createTherapyPath: vi.fn(), updatePathPhase: vi.fn(), getPathTemplates: () => Promise.resolve({ templates: [] }),
  getTherapyPath: vi.fn(),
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

const PAST = '2026-01-10T12:00:00.000Z';
const item = (over: Partial<PlanItem>): PlanItem => ({
  id: 1, rubric: 'custom', text: 'пункт', status: 'planned', position: 0,
  sourceAddress: null, source: null, taskId: null, phaseId: null, createdAt: PAST, updatedAt: PAST, ...over,
});
const phase = (over: object) => ({ id: 10, position: 0, name: 'Начало', goal: 'связь', weeksMin: null, weeksMax: null, templatePhaseId: null, startedAt: '2026-01-05', endedAt: null, criteriaDone: [], note: null, ...over });
const path = { id: 1, templateId: null, startDate: '2026-01-05', shownToClient: false, createdAt: PAST, phases: [phase({}), phase({ id: 11, position: 1, name: 'Середина', startedAt: null })] };
const client = { telegramId: 7, urlCode: 'aaaaaaah', name: 'Анна' } as unknown as TherapyClientSummary;

let db: PlanItem[] = [];
let storedPath: unknown = null;
beforeEach(() => {
  vi.clearAllMocks();
  db = [];
  storedPath = null;
  h.getTherapyPlan.mockImplementation(() => Promise.resolve(db.map((i) => ({ ...i }))));
  h.getTherapyPath.mockImplementation(() => Promise.resolve({ path: storedPath }));
  h.updatePlanItem.mockImplementation((id: number, body: Partial<PlanItem>) => {
    db = db.map((i) => (i.id === id ? { ...i, ...body, updatedAt: new Date().toISOString() } : i));
    return Promise.resolve(db.find((i) => i.id === id));
  });
  h.createPlanItems.mockImplementation((body: { text: string; rubric: PlanItem['rubric']; status?: PlanItem['status']; phaseId?: number }) => {
    const created = item({ id: 100 + db.length, text: body.text, rubric: body.rubric, status: body.status ?? 'planned', phaseId: body.phaseId ?? null });
    db = [...db, created];
    return Promise.resolve({ items: [created] });
  });
});

const show = () => render(<MemoryRouter><ClientPlanTab selectedClient={client} detail={makeClientDetail()} /></MemoryRouter>);
const sheet = () => screen.getByRole('region', { name: /На (ближайшей|первой) сессии|На сессии/ });
const rest = () => screen.getByRole('region', { name: 'Ещё в этой фазе' });

describe('лист ближайшей сессии', () => {
  it('«×» убирает дело в «Ещё в этой фазе» и ставит другое; после перечитывания так же', async () => {
    storedPath = path;
    db = [item({ id: 1, text: 'стул', status: 'active', phaseId: 10 }), item({ id: 2, text: 'письмо', phaseId: 10 })];
    const view = show();
    await screen.findByText('письмо');
    fireEvent.click(screen.getByRole('button', { name: 'Убрать с сессии: стул' }));
    await waitFor(() => expect(within(sheet()).getByText('письмо')).toBeTruthy());
    expect(within(rest()).getByText('стул')).toBeTruthy();
    view.unmount();
    show();
    await screen.findByText('письмо');
    expect(within(sheet()).queryByText('стул')).toBeNull();
    expect(within(rest()).getByRole('button', { name: '+ на сессию: стул' })).toBeTruthy();
  });

  it('«×» есть и у единственного дела: оно уходит с листа обратно в план', async () => {
    storedPath = path;
    db = [item({ id: 1, text: 'стул', status: 'active', phaseId: 10 })];
    show();
    fireEvent.click(await screen.findByRole('button', { name: 'Убрать с сессии: стул' }));
    await waitFor(() => expect(h.updatePlanItem).toHaveBeenCalledWith(1, { status: 'planned' }));
    await waitFor(() => expect(screen.queryByRole('checkbox', { name: 'Сделано: стул' })).toBeNull());
    expect(screen.getAllByText('стул').length).toBeGreaterThan(0);
  });

  it('галочка отмечает «сделано», повторное нажатие снимает', async () => {
    storedPath = path;
    db = [item({ id: 1, text: 'стул', status: 'active', phaseId: 10 })];
    show();
    const box = await screen.findByRole('checkbox', { name: 'Сделано: стул' });
    fireEvent.click(box);
    await waitFor(() => expect(h.updatePlanItem).toHaveBeenLastCalledWith(1, { status: 'done' }));
    await waitFor(() => expect((box as HTMLInputElement).disabled).toBe(false));
    expect((box as HTMLInputElement).checked).toBe(true);
    fireEvent.click(box);
    await waitFor(() => expect(h.updatePlanItem).toHaveBeenLastCalledWith(1, { status: 'active' }));
  });

  it('ничего не назначено — «Что возьмём на сессию?», при отрисовке ничего не пишется', async () => {
    storedPath = path;
    db = [item({ id: 2, text: 'письмо', phaseId: 10 })];
    show();
    await screen.findByText('Что возьмём на сессию?');
    expect(h.updatePlanItem).not.toHaveBeenCalled();
    expect(h.createPlanItems).not.toHaveBeenCalled();
    fireEvent.click(within(sheet()).getByRole('button', { name: '+ на сессию: письмо' }));
    await waitFor(() => expect(h.updatePlanItem).toHaveBeenCalledWith(2, { status: 'active' }));
  });

  it('вся фаза сделана — сколько осталось до перехода и «+ повторить»', async () => {
    storedPath = path;
    db = [item({ id: 1, text: 'стул', status: 'done', phaseId: 10 })];
    show();
    await screen.findByText('Всё из этой фазы сделано');
    fireEvent.click(screen.getByRole('button', { name: '+ повторить: стул' }));
    await waitFor(() => expect(within(sheet()).getByRole('checkbox', { name: 'Сделано: стул' })).toBeTruthy());
  });
});

describe('без пути', () => {
  it('пустой план: «С чего начать?», «Собрать путь» уходит одним запросом с фазой и делами', async () => {
    h.createTherapyPath.mockResolvedValue({ path: { ...path, templateId: 'general' } });
    show();
    fireEvent.click(await screen.findByRole('button', { name: 'Собрать путь' }));
    await waitFor(() => expect(h.createTherapyPath).toHaveBeenCalledTimes(1));
    const body = h.createTherapyPath.mock.calls[0][1];
    expect(body).toMatchObject({ templateId: 'general', startPhase: 0 });
    expect(body.items.map((i: { text: string }) => i.text)).toEqual(['История жизни и запрос', 'Опросник схем']);
  });

  it('свой пункт ставится на сессию; «Собрать путь» остаётся сверху', async () => {
    show();
    fireEvent.click(await screen.findByRole('button', { name: '+ Свой пункт' }));
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'познакомиться' } });
    fireEvent.click(screen.getByRole('button', { name: 'Сохранить' }));
    await waitFor(() => expect(h.createPlanItems).toHaveBeenCalledWith(expect.objectContaining({ text: 'познакомиться', status: 'active' })));
    expect(await screen.findByRole('checkbox', { name: 'Сделано: познакомиться' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Собрать путь' })).toBeTruthy();
  });

  it('невыданный пункт «Между сессиями» уходит заданием и отмечается в плане', async () => {
    db = [item({ id: 3, text: 'дневник', rubric: 'between' })];
    show();
    fireEvent.click(await screen.findByRole('button', { name: 'Действия с пунктом «дневник»' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Дать заданием' }));
    fireEvent.click(screen.getByRole('button', { name: 'создать задание: дневник' }));
    await waitFor(() => expect(h.updatePlanItem).toHaveBeenCalledWith(3, { taskId: 40 }));
  });
});

describe('путь', () => {
  it('нажатие на отрезок ленты показывает ту фазу, «К идущей фазе» возвращает лист', async () => {
    storedPath = path;
    show();
    fireEvent.click(await screen.findByRole('button', { name: /Фаза 2 из 2: Середина/ }));
    expect(screen.getByRole('region', { name: 'Пункты фазы' })).toBeTruthy();
    expect(screen.queryByRole('region', { name: /сессии/ })).toBeNull();
    // на телефоне и компьютере своя кнопка, лишнюю прячет CSS
    fireEvent.click(screen.getAllByRole('button', { name: 'К идущей фазе' })[0]);
    expect(sheet()).toBeTruthy();
  });

  it('после переходов между фазами список пунктов один, прежние не остаются на экране', async () => {
    storedPath = path;
    db = [item({ id: 1, text: 'раз', phaseId: 10 }), item({ id: 2, text: 'два', phaseId: 11 })];
    show();
    fireEvent.click(await screen.findByRole('button', { name: /Фаза 2 из 2: Середина/ }));
    expect(screen.getAllByRole('region', { name: /фазы$|фазе$/ })).toHaveLength(1);
    fireEvent.click(screen.getAllByRole('button', { name: 'К идущей фазе' })[0]);
    expect(screen.getAllByRole('region', { name: /фазы$|фазе$/ })).toHaveLength(1);
  });
});

describe('лист и списки после замечаний дизайнера', () => {
  const now = () => new Date().toISOString();

  it('первым — неотмеченное дело; отмеченные свёрнуты в «Сделано» и снимаются внутри; прошлой фазы их нет', async () => {
    storedPath = { ...path, phases: [phase({ endedAt: '2026-01-20' }), phase({ id: 11, position: 1, name: 'Середина', startedAt: '2026-01-20' })] };
    db = [
      item({ id: 1, text: 'прошлое', status: 'done', phaseId: 10, updatedAt: now() }),
      item({ id: 2, text: 'готово раз', status: 'done', phaseId: 11, position: 0, updatedAt: now() }),
      item({ id: 3, text: 'готово два', status: 'done', phaseId: 11, position: 1, updatedAt: now() }),
      item({ id: 4, text: 'впереди', status: 'active', phaseId: 11, position: 2 }),
    ];
    show();
    await screen.findByText('впереди');
    expect(within(sheet()).getAllByRole('checkbox').map((c) => c.getAttribute('aria-label'))).toEqual(['Сделано: впереди']);
    const toggle = within(sheet()).getByRole('button', { name: /^✓ Сделано: 2/ });
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(toggle);
    fireEvent.click(within(sheet()).getByRole('checkbox', { name: 'Сделано: готово раз' }));
    await waitFor(() => expect(h.updatePlanItem).toHaveBeenCalledWith(2, { status: 'active' }));
  });

  it('всё отмечено, а предложить есть что — сверху предложение, ниже сделанное', async () => {
    storedPath = path;
    db = [item({ id: 1, text: 'стул', status: 'done', phaseId: 10, updatedAt: now() }), item({ id: 2, text: 'письмо', phaseId: 10 })];
    show();
    await screen.findByText('Что возьмём на сессию?');
    expect(within(sheet()).getByRole('button', { name: '+ на сессию: письмо' })).toBeTruthy();
    expect(within(sheet()).getByRole('checkbox', { name: 'Сделано: стул' })).toBeTruthy();
  });

  it('в фазе видны три строки, «Ещё 2 ›» раскрывает; «не нужно» — последним и с «вернуть»', async () => {
    storedPath = path;
    db = [
      item({ id: 9, text: 'лишнее', status: 'dropped', phaseId: 10 }),
      ...[1, 2, 3, 4].map((n) => item({ id: n, text: `дело ${n}`, phaseId: 10, position: n })),
      item({ id: 8, text: 'на листе', status: 'active', phaseId: 10 }),
    ];
    show();
    await screen.findByText('на листе');
    expect(within(rest()).queryByText('дело 4')).toBeNull();
    const more = within(rest()).getByRole('button', { name: /Ещё 2/ });
    fireEvent.click(more);
    expect(more.getAttribute('aria-expanded')).toBe('true');
    expect(within(rest()).getAllByRole('listitem').at(-1)!.textContent).toContain('лишнее');
    fireEvent.click(within(rest()).getByRole('button', { name: 'вернуть: лишнее' }));
    await waitFor(() => expect(h.updatePlanItem).toHaveBeenCalledWith(9, { status: 'planned' }));
  });

  it('свои пункты без пути и с листа сразу на листе с галочкой и «×»', async () => {
    db = [item({ id: 1, text: 'первое', status: 'active' })];
    show();
    fireEvent.click(await screen.findByRole('button', { name: '+ Свой пункт' }));
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'второе' } });
    fireEvent.click(screen.getByRole('button', { name: 'Сохранить' }));
    expect(await screen.findByRole('checkbox', { name: 'Сделано: второе' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Убрать с сессии: второе' })).toBeTruthy();
  });

  it('пока план перечитывается после сборки, действия листа закрыты', async () => {
    h.createTherapyPath.mockImplementation(() => {
      h.getTherapyPlan.mockImplementation(() => new Promise(() => {}));
      storedPath = { ...path, templateId: 'general' };
      return Promise.resolve({ path: { ...path, templateId: 'general' } });
    });
    db = [item({ id: 1, text: 'стул', status: 'active' })];
    show();
    fireEvent.click(await screen.findByRole('button', { name: 'Собрать путь' }));
    await screen.findByRole('list', { name: 'Фазы пути' });
    await waitFor(() => expect((screen.getByRole('checkbox', { name: 'Сделано: стул' }) as HTMLInputElement).disabled).toBe(true));
  });
});

describe('сбой пути и плана', () => {
  const alerts = () => screen.getAllByRole('alert');
  it('оба не пришли — одна плашка с одной «Повторить», она перечитывает оба', async () => {
    h.getTherapyPath.mockRejectedValue(new Error('net'));
    h.getTherapyPlan.mockRejectedValue(new Error('net'));
    show();
    await screen.findByText(/Не удалось загрузить путь и план/);
    expect(alerts()).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: 'Повторить' }));
    await waitFor(() => expect(h.getTherapyPath).toHaveBeenCalledTimes(2));
    expect(h.getTherapyPlan).toHaveBeenCalledTimes(2);
  });
  it('не пришёл только план — плашка про план, путь не перечитывается', async () => {
    h.getTherapyPlan.mockRejectedValue(new Error('net'));
    show();
    await screen.findByText(/Не удалось загрузить план\./);
    fireEvent.click(screen.getByRole('button', { name: 'Повторить' }));
    await waitFor(() => expect(h.getTherapyPlan).toHaveBeenCalledTimes(2));
    expect(h.getTherapyPath).toHaveBeenCalledTimes(1);
  });
});
