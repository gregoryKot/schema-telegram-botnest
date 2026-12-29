// @vitest-environment jsdom
// «Ещё»: каждая строка ведёт куда обещает; кабинет терапевта — только терапевту.
// Сюда с главной переехали (владелец 2026-11-05): строка «Задания» → узел заданий,
// сигнальная карточка моста к терапевту, строка «самопомощь, не замена терапии».
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { MoreSection } from './MoreSection';
import { requestTasksOpen } from './tasks/tasksLaunch';
import { requestCrisisOpen } from './practice/crisisLaunch';

const trackHomeTile = vi.hoisted(() => vi.fn());
const trackNudge = vi.hoisted(() => vi.fn());
vi.mock('../components/therapy/trackTherapyNudge', () => ({ trackTherapyNudge: trackNudge }));
vi.mock('./today/trackHomeTile', () => ({ trackHomeTile }));

vi.mock('../components/HomeScreenOfferCard', () => ({ HomeScreenOfferCard: () => null }));
vi.mock('./tasks/TasksHub', () => ({
  TasksHub: (p: { onClose: () => void; openTaskId?: number }) => (
    <div data-testid="tasks-hub" data-task={String(p.openTaskId ?? '')}><button onClick={p.onClose}>закрыть задания</button></div>
  ),
}));
vi.mock('../api', () => ({
  api: {
    getSchemaDiary: vi.fn().mockResolvedValue([]), getModeDiary: vi.fn().mockResolvedValue([]), getGratitudeDiary: vi.fn().mockResolvedValue([]), getDiaryCount: vi.fn().mockResolvedValue({ count: 0 }),
    history: vi.fn().mockResolvedValue([]), trackEvent: vi.fn(), updateSettings: vi.fn().mockResolvedValue(undefined),
    getTasks: vi.fn().mockResolvedValue([]),
    // Сервер согласен с устройством: терапевт в кэше есть — есть и связь.
    getTherapyRelation: vi.fn(() => Promise.resolve(localStorage.getItem('therapy_contact_name') === 'терапевту'
      ? { role: 'client', status: 'active', partnerName: null, code: null, nextSession: null, therapistChatUrl: localStorage.getItem('therapy_contact_url') || null }
      : null)),
  },
  reportClientError: vi.fn(),
}));
import { api } from '../api';
const mockApi = api as unknown as Record<string, ReturnType<typeof vi.fn>>;
vi.mock('../components/JourneySheet', () => ({
  JourneySheet: (p: { onClose: () => void }) => <div data-testid="journey"><button onClick={p.onClose}>закрыть путь</button></div>,
}));
vi.mock('../components/caseFlow/CaseFlowHost', () => ({
  CaseFlowHost: (p: { start: string; onClose: () => void; onOpenTracker: () => void; onOpenSchema: (o?: { tab?: string }) => void }) => (
    <div data-testid="case-flow" data-start={p.start}>
      <button onClick={p.onClose}>закрыть карту</button>
      <button onClick={p.onOpenTracker}>трекер с карты</button>
      <button onClick={() => p.onOpenSchema({ tab: 'modes' })}>режимы с карты</button>
    </div>
  ),
}));
vi.mock('../components/WhySheet', () => ({
  WhySheet: (p: { onClose: () => void; auto?: boolean }) => <div data-testid="why" data-auto={String(!!p.auto)}><button onClick={p.onClose}>закрыть зачем</button></div>,
}));

beforeEach(() => { localStorage.clear(); trackNudge.mockClear(); mockApi.history.mockResolvedValue([]); mockApi.getModeDiary.mockResolvedValue([]); });
afterEach(cleanup);

function setup(userRole: 'CLIENT' | 'THERAPIST' = 'CLIENT') {
  const h = {
    onNavigate: vi.fn(), onOpenSchema: vi.fn(), onOpenAdvanced: vi.fn(), onOpenTherapistCabinet: vi.fn(),
    onOpenTracker: vi.fn(), onOpenChildhoodWheel: vi.fn(),
  };
  render(<MemoryRouter><MoreSection {...h} userRole={userRole} /></MemoryRouter>);
  return h;
}
const row = (title: string) => screen.getByRole('button', { name: new RegExp(`^${title}`) });

describe('MoreSection', () => {
  it('заголовок и все строки списка', () => {
    setup();
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Всё остальное');
    for (const t of ['Мои паттерны', 'Мой путь', 'Практики', 'Поговорить с кем-то', 'Мне очень плохо', 'Профиль', 'Настройки', 'Зачем это всё']) {
      expect(row(t)).toBeTruthy();
    }
  });

  // К10: тест на схемы — внутри «Моих паттернов», «Карта себя» — в шапке «Сегодня» и в «Моих паттернах»,
  // свои цели без терапевта — в «Практиках»; в «Ещё» их строк нет, подписи говорят, где они.
  it('без дублей: ни теста, ни карты, ни заданий без терапевта; подписи ведут к ним', () => {
    setup();
    for (const t of ['Тест на схемы', 'Карта себя', 'Задания']) expect(screen.queryByRole('button', { name: new RegExp(`^${t}`) })).toBeNull();
    expect(row('Мои паттерны').textContent).toContain('тест на схемы');
    expect(row('Практики').textContent).toContain('свои цели');
    expect(screen.getAllByRole('region').map(r => r.getAttribute('aria-labelledby'))).toEqual(['cm-group-grow', 'cm-group-do', 'cm-group-therapist']);
  });

  it('служебное — одной строкой после кризисного входа: профиль, настройки, «Зачем это всё»', () => {
    setup();
    const line = screen.getByRole('navigation', { name: 'Настройки и помощь' });
    expect(within(line).getAllByRole('button').map(b => b.textContent)).toEqual(['Профиль', 'Настройки', 'Зачем это всё']);
    expect(row('Мне очень плохо').compareDocumentPosition(line) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('переходы: паттерны, практики, профиль (в нём же терапевт) — в свои разделы', () => {
    const h = setup();
    fireEvent.click(row('Мои паттерны'));
    expect(h.onNavigate).toHaveBeenLastCalledWith('schemas');
    fireEvent.click(row('Практики'));
    expect(h.onNavigate).toHaveBeenLastCalledWith('practice');
    fireEvent.click(row('Профиль'));
    expect(h.onNavigate).toHaveBeenLastCalledWith('profile');
  });

  // Аудит 2026-11, правило №7: «Мне очень плохо» вела в «Практики», где телефоны
  // доверия прятались за второй такой же строкой — три касания и поиск. Теперь одно.
  it('«Мне очень плохо» сразу открывает телефоны доверия, без перехода в другой раздел', () => {
    const h = setup();
    expect(screen.queryByText(/8-800-100-49-94/)).toBeNull();
    fireEvent.click(row('Мне очень плохо'));
    expect(screen.getAllByText(/8-800-100-49-94/).length).toBeGreaterThan(0);
    expect(h.onNavigate).not.toHaveBeenCalled();
  });

  it('настройки открываются', () => {
    const h = setup();
    fireEvent.click(row('Настройки'));
    expect(h.onOpenAdvanced).toHaveBeenCalledTimes(1);
  });

  it('«Зачем это всё» и «Мой путь» открывают свои листы и закрываются', () => {
    setup();
    fireEvent.click(row('Зачем это всё'));
    expect(trackHomeTile).toHaveBeenCalledWith('why');
    expect(screen.getByTestId('why').getAttribute('data-auto')).toBe('false');
    fireEvent.click(screen.getByText('закрыть зачем'));
    expect(screen.queryByTestId('why')).toBeNull();
    fireEvent.click(row('Мой путь'));
    expect(screen.getByTestId('journey')).toBeTruthy();
    fireEvent.click(screen.getByText('закрыть путь'));
    expect(screen.queryByTestId('journey')).toBeNull();
  });

  it('строки «Терапевт» нет: без своего терапевта в группе только «Поговорить с кем-то»', () => {
    setup();
    expect(screen.queryByRole('button', { name: /^Терапевт/ })).toBeNull();
  });

  it('кабинет терапевта: у клиента строки нет, у терапевта есть и ведёт в кабинет', () => {
    setup('CLIENT');
    expect(screen.queryByRole('button', { name: /Кабинет терапевта/ })).toBeNull();
    cleanup();
    const h = setup('THERAPIST');
    fireEvent.click(row('Кабинет терапевта'));
    expect(h.onOpenTherapistCabinet).toHaveBeenCalledTimes(1);
  });

  it('«Поговорить с кем-то» — в группе «Терапевт» и открывает лист с вводом кода', () => {
    setup();
    const group = screen.getByRole('region', { name: 'Терапевт' });
    expect(within(group).getAllByRole('button')[0].textContent).toMatch(/^Поговорить с кем-то/);
    expect(row('Поговорить с кем-то').textContent).toContain('Если хочется в терапию');
    fireEvent.click(row('Поговорить с кем-то'));
    expect(trackNudge).toHaveBeenCalledWith('more', 'open', undefined);
    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(screen.getByRole('textbox', { name: 'Код от терапевта' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Назад' }));
  });

  it('терапевт подключён: строка «Написать терапевту» — ссылка на него, событие write', () => {
    localStorage.setItem('therapy_contact_url', 'tg://user?id=42');
    localStorage.setItem('therapy_contact_name', 'терапевту');
    setup();
    expect(screen.queryByRole('button', { name: /^Поговорить с кем-то/ })).toBeNull();
    const link = within(screen.getByRole('region', { name: 'Терапевт' })).getByRole('link', { name: /^Написать терапевту/ });
    expect(link.getAttribute('href')).toBe('tg://user?id=42');
    expect(link.textContent).toContain('Связь с терапевтом');
    fireEvent.click(link);
    expect(trackNudge).toHaveBeenCalledWith('more', 'write', undefined);
  });

  // Аудит 2026-11, U4: у клиента свой терапевт без Telegram, а строка звала
  // «Встреча с автором приложения».
  it('свой терапевт без канала связи: строка про своего терапевта, не про автора; открывает лист', () => {
    localStorage.setItem('therapy_contact_url', '');
    localStorage.setItem('therapy_contact_name', 'терапевту');
    setup();
    const r = row('Терапевт рядом');
    expect(r.textContent).toContain('Твой терапевт и ближайшая встреча');
    expect(document.body.textContent).not.toContain('Встреча с автором приложения');
    fireEvent.click(r);
    expect(trackNudge).toHaveBeenCalledWith('more', 'open', undefined);
    expect(screen.getByRole('heading', { level: 1, name: 'Терапевт рядом' })).toBeTruthy();
  });

  it('пользователю-терапевту строки нет', () => {
    localStorage.setItem('therapy_contact_url', 'tg://user?id=1');
    localStorage.setItem('therapy_contact_name', 'вам');
    localStorage.setItem('therapy_is_therapist', '1');
    setup();
    expect(screen.queryByText('Поговорить с кем-то')).toBeNull();
    expect(screen.queryByText(/Написать терапевту/)).toBeNull();
  });

  // Владелец 2026-11-08: «если терапевт — то ничего». Роль из профиля приходит раньше,
  // чем кэш контакта (therapy_is_therapist): без него карточка и строка внизу всплывали.
  it('роль терапевта без кэша контакта: ни карточки, ни строки внизу', async () => {
    setup('THERAPIST');
    await waitFor(() => expect(mockApi.getModeDiary).toHaveBeenCalled());
    await Promise.resolve();
    expect(screen.queryByText('Поговорить с кем-то')).toBeNull();
    expect(screen.queryByText(/Разобраться глубже/)).toBeNull();
    expect(trackNudge).not.toHaveBeenCalled();
  });

  it('свой терапевт: карточки «Терапия» нет, задания — строкой в «Делать»', async () => {
    localStorage.setItem('therapy_contact_url', 'tg://user?id=42');
    localStorage.setItem('therapy_contact_name', 'терапевту');
    setup();
    await waitFor(() => expect(mockApi.getModeDiary).toHaveBeenCalled());
    await Promise.resolve();
    expect(screen.queryByText(/Разобраться глубже/)).toBeNull();
    expect(screen.queryByRole('button', { name: 'Скрыть' })).toBeNull();
    expect(within(screen.getByRole('region', { name: 'Делать' })).getByRole('button', { name: /^Задания/ }).textContent).toContain('От терапевта');
  });

  // Владелец 2026-11-08: карточка вверху «Ещё» скрывается, вход остаётся строкой списка.
  it('«Скрыть» убирает карточку, строка «Поговорить с кем-то» в списке остаётся', async () => {
    setup();
    fireEvent.click(await screen.findByRole('button', { name: 'Скрыть' }));
    expect(screen.queryByText(/Разобраться глубже/)).toBeNull();
    expect(trackNudge).toHaveBeenCalledWith('home_card', 'dismiss');
    fireEvent.click(row('Поговорить с кем-то'));
    expect(screen.getByRole('dialog')).toBeTruthy();
  });

  // #925: на ≥768 эти строки дублируют левое меню и скрыты CSS-классом; на телефоне «Ещё» полное.
  it('телефонный класс (cm-phone-only) только у «Мои паттерны», «Практики», «Профиль», «Настройки»', () => {
    setup();
    const phone = ['Мои паттерны', 'Практики', 'Профиль', 'Настройки'];
    for (const t of ['Зачем это всё', 'Мои паттерны', 'Практики', 'Мой путь', 'Поговорить с кем-то', 'Настройки', 'Профиль']) {
      expect([t, row(t).className.includes('cm-phone-only')]).toEqual([t, phone.includes(t)]);
    }
  });
});

describe('MoreSection — то, что переехало с главной', () => {
  const lowDays = ['26', '25', '24', '23', '22'].map(d => ({
    date: `2026-10-${d}`,
    ratings: { attachment: 3, autonomy: 3, expression: 3, play: 3, limits: 3 },
  }));

  const connect = () => { localStorage.setItem('therapy_contact_url', 'tg://user?id=42'); localStorage.setItem('therapy_contact_name', 'терапевту'); };

  it('строка «Задания» открывает узел заданий, его закрытие возвращает список', async () => {
    connect();
    setup();
    fireEvent.click(row('Задания'));
    expect(await screen.findByTestId('tasks-hub')).toBeTruthy();
    fireEvent.click(screen.getByText('закрыть задания'));
    await waitFor(() => expect(screen.queryByTestId('tasks-hub')).toBeNull());
    expect(row('Задания')).toBeTruthy();
  });

  // Аудит 2026-11, U2: о новом задании терапевта узнать было неоткуда.
  it('новые задания терапевта — счётчик на строке «Задания»; свои цели и выполненные не считаются', async () => {
    const t = { userId: 1, type: 'custom', text: 'x', targetDays: null, needId: null, dueDate: null, completedAt: null, createdAt: '2026-11-05T10:00:00.000Z' };
    mockApi.getTasks.mockResolvedValueOnce([
      { ...t, id: 1, assignedBy: 9, done: null },
      { ...t, id: 2, assignedBy: 9, done: null },
      { ...t, id: 3, assignedBy: 9, done: true },
      { ...t, id: 4, assignedBy: null, done: null },
    ]);
    setup();
    expect(await within(await screen.findByRole('button', { name: /^Задания/ })).findByLabelText('новых: 2')).toBeTruthy();
  });

  it('без терапевта новые задания всё равно видны строкой «Задания»', async () => {
    const t = { userId: 1, type: 'custom', text: 'x', targetDays: null, needId: null, dueDate: null, completedAt: null, createdAt: '2026-11-05T10:00:00.000Z' };
    mockApi.getTasks.mockResolvedValueOnce([{ ...t, id: 1, assignedBy: 9, done: null }]);
    setup();
    expect(await within(await screen.findByRole('button', { name: /^Задания/ })).findByLabelText('новых: 1')).toBeTruthy();
  });

  it('нет новых — счётчика нет', async () => {
    connect();
    setup();
    await waitFor(() => expect(mockApi.getTasks).toHaveBeenCalled());
    expect(within(row('Задания')).queryByLabelText(/новых/)).toBeNull();
  });

  it('ссылка из уведомления (tasks_<id>) открывает узел заданий с этим заданием', async () => {
    requestTasksOpen(5);
    setup();
    expect((await screen.findByTestId('tasks-hub')).getAttribute('data-task')).toBe('5');
  });

  it('строка общего поиска «Мне очень плохо» открывает лист с телефонами доверия, один раз', () => {
    requestCrisisOpen();
    setup();
    expect(screen.getAllByRole('link', { name: /Позвонить на телефон доверия/ }).length).toBeGreaterThan(0);
    cleanup();
    setup();
    expect(screen.queryByRole('link', { name: /Позвонить на телефон доверия/ })).toBeNull();
  });

  // #2047: призыв к терапии не повторяется третьей строкой внизу — строка списка и карточка.
  it('внизу нет строки «Поговорить →»; без сигнала — спокойная карточка, без «Не сейчас»', async () => {
    setup();
    expect(await screen.findByText(/Разобраться глубже/)).toBeTruthy();
    expect(screen.queryByText(/Приложение — самопомощь, не замена терапии/)).toBeNull();
    expect(screen.queryByRole('button', { name: 'Поговорить →' })).toBeNull();
    expect(screen.queryByText('Не сейчас')).toBeNull();
  });

  it('сигнал по трём низким дням: карточка стоит под списком, «Не сейчас» прячет', async () => {
    mockApi.history.mockResolvedValue(lowDays);
    setup();
    const eyebrow = await screen.findByText('Три последних заполненных дня: индекс не выше 4');
    const list = document.querySelector('.ds-rows')!;
    expect(eyebrow.compareDocumentPosition(list) & Node.DOCUMENT_POSITION_PRECEDING).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Не сейчас' }));
    expect(screen.queryByText('Три последних заполненных дня: индекс не выше 4')).toBeNull();
  });

  it('записи режимов из дневника доходят до сигнала: три раза один режим', async () => {
    const daysAgoIso = (n: number) => new Date(Date.now() - n * 86_400_000).toISOString();
    mockApi.history.mockResolvedValue([6, 5, 4, 3, 2].map(i => ({ date: `2026-10-0${i}`, ratings: { attachment: 7, autonomy: 7, expression: 7, play: 7, limits: 7 } })));
    mockApi.getModeDiary.mockResolvedValue([1, 2, 3].map(i => ({ id: i, modeId: 'punitive_critic', situation: 'x', createdAt: daysAgoIso(i) })));
    setup();
    expect(await screen.findByText(/3 раза за две недели/)).toBeTruthy();
  });
});
