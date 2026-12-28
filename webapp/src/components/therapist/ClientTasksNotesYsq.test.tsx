// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render as rtlRender, screen, cleanup, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ClientTasksTab } from './ClientTasksTab';
import { ClientNotesTab } from './ClientNotesTab';
import { GuideTermContext } from './guide/guideTermContext';
import { ClientYSQTab } from './ClientYSQTab';
import type { ClientData, TherapyClientSummary, UserTask } from '../../api';
import { codeOf, makeClientDetail } from './clientDetail.test-helpers';
const render = (ui: Parameters<typeof rtlRender>[0]) => rtlRender(ui, { wrapper: MemoryRouter }); // вкладки пишут объект в адрес (clientObjectParam)

afterEach(cleanup);

const task = (id: number, over: Partial<UserTask>): UserTask => ({
  id, assignedBy: 2, type: 'custom', text: `задание ${id}`, targetDays: null, needId: null,
  dueDate: null, done: null, completedAt: null, createdAt: '2026-10-01T10:00:00Z', ...over,
});
const client = (telegramId: number): TherapyClientSummary => ({
  urlCode: codeOf(telegramId), name: null, clientAlias: null, streak: 0, lastActiveDate: null, todayIndex: null, recentIndexHistory: [],
  relationCreatedAt: '2026-10-01T10:00:00Z', therapyStartDate: null, nextSession: null, meetingDays: [], schemaIds: [],
});
const detailOf = makeClientDetail;
const YSQ_RUN = { id: 1, completedAt: '2026-10-01T10:00:00Z', scores: [{ id: 'failure', pct5plus: 70 }] };
const ysqData: ClientData = {
  name: null, mySchemaIds: [], myModeIds: [], ysqActiveSchemaIds: [], ysqHistory: [YSQ_RUN], ysqCompletedAt: YSQ_RUN.completedAt,
};


describe('ClientTasksTab', () => {
  it('считает активные, склоняет подпись', () => {
    const detail = detailOf({ clientTasks: [task(1, {}), task(2, {}), task(3, { done: true, completedAt: '2026-10-05T10:00:00Z' })] });
    render(<ClientTasksTab detail={detail} onAssign={vi.fn()} />);
    expect(screen.getByRole('region', { name: 'Задания' }).querySelector('.tcp-blank-h small')?.textContent).toBe('2'); // число — активные, без сделанных
    expect(screen.getByText(/^выполнено 5 октября/)).toBeTruthy(); // сделанное — строкой под активными, статус в правой подписи
  });

  it('закрытых больше трёх — остальные за «Ещё N», по тапу показываются', () => {
    const closed = [1, 2, 3, 4, 5].map((i) => task(i, { done: true, completedAt: `2026-10-0${i}T10:00:00Z` }));
    const { container } = render(<ClientTasksTab detail={detailOf({ clientTasks: closed })} onAssign={vi.fn()} />);
    expect(container.querySelectorAll('.tcp-row')).toHaveLength(3);
    fireEvent.click(screen.getByRole('button', { name: /Ещё 2 сделанных и закрытых/ }));
    expect(container.querySelectorAll('.tcp-row')).toHaveLength(5);
  });

  // QA 2026-10-26: все четыре шаблона открывали лист с «Трекером потребностей».
  it('шаблон открывает назначение со своим типом и текстом', () => {
    const onAssign = vi.fn();
    render(<ClientTasksTab detail={detailOf({ clientTasks: [], selectedClient: client(7) })} onAssign={onAssign} />);
    fireEvent.click(screen.getByText('Письмо себе в детстве'));
    expect(onAssign).toHaveBeenLastCalledWith({ type: 'letter_to_self', origin: 'template' });
    fireEvent.click(screen.getByText('Дневник режима'));
    expect(onAssign).toHaveBeenLastCalledWith(expect.objectContaining({ type: 'custom', text: expect.stringContaining('Дневник режима') }));
    expect(screen.queryByText('Imagery rescripting')).toBeNull();
  });

  it('офлайн-клиенту — без шаблонов упражнений и без заметки, ссылающейся на эту же вкладку', () => {
    render(<ClientTasksTab detail={detailOf({ clientTasks: [], selectedClient: { ...client(-3), offline: true } })} onAssign={vi.fn()} />);
    expect(screen.queryByText('Письмо себе в детстве')).toBeNull();
    expect(screen.queryByText(/Клиент не пользуется приложением/)).toBeNull();
    expect(screen.getByRole('heading', { name: 'Заданий пока нет' })).toBeTruthy();
  });

  // QA 2026-11: квадрат 22×22 с рамкой акцента слева выглядел чекбоксом, но на нажатие не отвечал — терапевт задание
  // клиента не отмечает. Статус — срок или «выполнено …» справа, нажимаемого на вид квадрата нет.
  it('строка задания — знак слева, срок справа; ярлыка статуса и квадрата-«чекбокса» нет', () => {
    const detail = detailOf({ clientTasks: [task(1, {}), task(2, { done: true, completedAt: '2026-10-05T10:00:00Z' })], setShowAssign: vi.fn() });
    const { container } = render(<ClientTasksTab detail={detail} onAssign={vi.fn()} />);
    expect(container.querySelector('.tb-check')).toBeNull();
    const rows = [...container.querySelectorAll('.tcp-row')];
    expect(rows).toHaveLength(2);
    for (const row of rows) {
      expect(row.querySelector('.pp-tag, .ds-badge')).toBeNull();
      expect(row.querySelector('[role="checkbox"], input[type="checkbox"]')).toBeNull();
      expect(row.firstElementChild?.className).toBe('tcp-row-lead');
    }
    const right = rows.map(r => r.querySelector('.tcp-row-r')?.textContent ?? '');
    expect(right[0]).toMatch(/^назначено 1\sоктября/);
    expect(right[1]).toMatch(/^выполнено 5\sоктября$/);
  });

  it('длинный текст задания свёрнут, короткий — без кнопки', () => {
    render(<ClientTasksTab detail={detailOf({ clientTasks: [task(1, { text: 'слово '.repeat(80) }), task(2, {})], setShowAssign: vi.fn() })} onAssign={vi.fn()} />);
    expect(screen.getAllByRole('button', { name: 'Показать целиком: задание' })).toHaveLength(1);
  });

  // Регрессия: терапевт видел сырой id режима «invincible_oc» вместо
  // названия — вкладка рисовала task.text как есть.
  it('mode_intro — название режима, сырой id не виден', () => {
    const detail = detailOf({ clientTasks: [task(1, { type: 'mode_intro', text: 'invincible_oc' })], setShowAssign: vi.fn() });
    render(<ClientTasksTab detail={detail} onAssign={vi.fn()} />);
    expect(screen.getByText('Карточка режима: Неуязвимый Гиперконтролёр')).toBeTruthy();
    expect(screen.queryByText(/invincible_oc/)).toBeNull();
  });
});

// QA 2026-10-26: серия «Трекер 3 дн» просрочилась, бэкенд закрыл её
// (done=false): статус — одна модель (shared/tasks/taskStatus) для карточки и сводок.
describe('ClientTasksTab — «не вышло» и прогресс серии', () => {
  it('закрытая серия — «Не вышло», в активные не считается, стоит после открытых', () => {
    const detail = detailOf({
      clientTasks: [
        task(1, { type: 'tracker_streak', text: 'Отмечать потребности 3 дня подряд', targetDays: 3, progress: 1, done: false, completedAt: '2026-10-05T12:00:00Z' }),
        task(2, { text: 'открытое' }),
      ],
      setShowAssign: vi.fn(),
    });
    render(<ClientTasksTab detail={detail} onAssign={vi.fn()} />);
    expect(screen.getByRole('region', { name: 'Задания' }).querySelector('.tcp-blank-h small')?.textContent).toBe('1');
    expect(screen.getByText('Не вышло')).toBeTruthy();
    expect(screen.getByText('закрыто 5 октября · 1 из 3 дней')).toBeTruthy();
    const rows = screen.getAllByText(/открытое|Отмечать потребности/).map(n => n.textContent);
    expect(rows).toEqual(['открытое', 'Отмечать потребности 3 дня подряд']);
  });

  it('серия в работе — прогресс «1 из 7 дней», как у клиента «1/7»', () => {
    const detail = detailOf({
      clientTasks: [task(1, { type: 'diary_streak', text: 'Заполнять дневник 7 дней подряд', targetDays: 7, progress: 1 })],
      setShowAssign: vi.fn(),
    });
    render(<ClientTasksTab detail={detail} onAssign={vi.fn()} />);
    expect(screen.getByText(/1 из 7 дней/)).toBeTruthy();
  });
});

describe('ClientNotesTab', () => {
  it('фильтр по типу и раскрытие карточки с полями', () => {
    render(<ClientNotesTab onAssign={vi.fn()}
      clientDiary={[{ type: 'gratitude', date: '2026-10-02', excerpt: 'спасибо за день' }]}
      clientModeNotesData={[{ modeId: 'x', triggers: 'шум', feelings: '', thoughts: '', needs: '', behavior: '', origins: '', healthyView: '', modeFunction: '', needsMet: '' }]}
      clientSchemaNotesData={[]}
    />);
    expect(screen.getByText('спасибо за день')).toBeTruthy();
    fireEvent.click(screen.getByRole('tab', { name: /Режимы/ }));
    expect(screen.queryByText('спасибо за день')).toBeNull();
    expect(screen.queryByText('шум')).toBeNull();
    fireEvent.click(screen.getByText('Режим-карточка'));
    expect(screen.getByText('шум')).toBeTruthy();
    fireEvent.click(screen.getByRole('tab', { name: /Схемы/ }));
    expect(screen.getByText('В этой категории записей нет')).toBeTruthy();
  });
});

// #906: заголовков у вкладок карточки клиента нет ни на одной — имя уже во
// вкладке шапки (решение #902 для «Концептуализации» распространено на все);
// пустые состояния — общий ds-empty, а не свой курсив/центровка.
describe('вкладки без заголовков, пустые состояния — ds-empty (#906)', () => {
  it('«Записи клиента»: без заголовка, фильтр подвкладками; пустая категория — ds-empty', () => {
    const { container } = render(<ClientNotesTab onAssign={vi.fn()}
      clientDiary={[{ type: 'gratitude', date: '2026-10-02', excerpt: 'спасибо за день' }]}
      clientModeNotesData={[]}
      clientSchemaNotesData={[]}
    />);
    expect(container.querySelector('h2')).toBeNull();
    expect(container.querySelector('.ds-page > .lt [role="tablist"]')).not.toBeNull();
    fireEvent.click(screen.getByRole('tab', { name: /Схемы/ }));
    expect(screen.getByText('В этой категории записей нет').classList.contains('ds-empty')).toBe(true);
  });

  it('«Записи клиента»: после встречи — раздел с датой встречи, раньше — свой раздел, карточки — раздел справа', () => {
    const { container } = render(<ClientNotesTab onAssign={vi.fn()} meetingDay="2026-11-27"
      clientDiary={[
        { type: 'gratitude', date: '2026-11-29', excerpt: 'после встречи' },
        { type: 'gratitude', date: '2026-11-18', excerpt: 'до встречи' },
      ]}
      clientModeNotesData={[{ modeId: 'x', triggers: 'шум', feelings: '', thoughts: '', needs: '', behavior: '', origins: '', healthyView: '', modeFunction: '', needsMet: '' }]}
      clientSchemaNotesData={[]}
    />);
    const section = (name: string) => container.querySelector<HTMLElement>(`section[aria-label^="${name}"]`)!;
    expect(section('После встречи').getAttribute('aria-label')).toMatch(/^После встречи 27 ноя/);
    expect(section('После встречи').textContent).toContain('после встречи');
    expect(section('Раньше').textContent).toContain('до встречи');
    expect(section('Карточки').textContent).toContain('Режим-карточка');
  });

  it('«Записи клиента» без встречи — раздела «После встречи» нет, записи одним разделом', () => {
    const { container } = render(<ClientNotesTab onAssign={vi.fn()}
      clientDiary={[{ type: 'gratitude', date: '2026-11-29', excerpt: 'спасибо' }]}
      clientModeNotesData={[]} clientSchemaNotesData={[]}
    />);
    expect(screen.queryByText(/После встречи/)).toBeNull();
    expect(screen.queryByText('Раньше')).toBeNull();
    expect(container.querySelector('section[aria-label="Записи"]')!.textContent).toContain('спасибо');
  });

  it('«Записи клиента» без единой записи — общий пустой блок с «Дать дневник»', () => {
    const onAssign = vi.fn();
    render(<ClientNotesTab clientDiary={[]} clientModeNotesData={[]} clientSchemaNotesData={[]} onAssign={onAssign} />);
    expect(screen.getByRole('heading', { name: 'Записей пока нет' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Дать дневник' }));
    expect(onAssign).toHaveBeenCalledWith(expect.objectContaining({ type: 'custom' }));
  });

  it('YSQ с прохождениями: без заголовка — тихая строка «Опросник Янга · пройден … · 1 раз», действия остаются', () => {
    const { container } = render(<ClientYSQTab
      clientData={ysqData} selectedClient={client(7)} selfSchemaIds={[]} ysqSchemaIds={['failure']}
      ysqRequested={false} ysqError="" exportCopied={false} handleRequestYsq={vi.fn()} handleExport={vi.fn()}
    />);
    expect(container.querySelector('h2')).toBeNull();
    const parts = [...container.querySelectorAll('.tcp-status-info > span:not(.tcp-status-dot)')].map(e => e.textContent);
    expect(parts[0]).toBe('Опросник Янга');
    expect(parts[1]).toMatch(/^пройден 1 окт/);
    expect(parts[2]).toBe('1 раз');
    expect(screen.getByRole('button', { name: 'Экспорт' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Запросить повтор' })).toBeTruthy();
    expect(screen.queryByText(/экспортировать нечего/)).toBeNull();
  });

  it('YSQ: выраженные — плитками, невыраженные — строками раздела «Не выражены»', () => {
    const data: ClientData = { ...ysqData, ysqHistory: [{ ...YSQ_RUN, scores: [{ id: 'failure', pct5plus: 70 }, { id: 'mistrust', pct5plus: 10, avg: 2 }] }] };
    const { container } = render(<ClientYSQTab
      clientData={data} selectedClient={client(7)} selfSchemaIds={[]} ysqSchemaIds={[]}
      ysqRequested={false} ysqError="" exportCopied={false} handleRequestYsq={vi.fn()} handleExport={vi.fn()}
    />);
    expect(container.querySelectorAll('.ty-card')).toHaveLength(1);
    expect(container.querySelector('section[aria-label="Не выражены"] .ty-off')).not.toBeNull();
    expect(container.querySelector('.ty-card')!.textContent).toContain('«5–6»: 70%');
  });

  it('строка «Не выражены» целиком открывает запись схемы в справочнике', () => {
    const open = vi.fn();
    const data: ClientData = { ...ysqData, ysqHistory: [{ ...YSQ_RUN, scores: [{ id: 'mistrust', pct5plus: 10, avg: 2 }] }] };
    const { container } = render(<GuideTermContext.Provider value={open}><ClientYSQTab
      clientData={data} selectedClient={client(7)} selfSchemaIds={[]} ysqSchemaIds={[]}
      ysqRequested={false} ysqError="" exportCopied={false} handleRequestYsq={vi.fn()} handleExport={vi.fn()}
    /></GuideTermContext.Provider>);
    fireEvent.click(container.querySelector('button.ty-off')!);
    expect(open).toHaveBeenCalledWith({ kind: 'schema', id: 'mistrust' });
  });

  it('YSQ с прохождениями, пустой концепт: «Экспорт» недоступен, причина строкой', () => {
    render(<ClientYSQTab
      clientData={ysqData} selectedClient={client(7)} selfSchemaIds={[]} ysqSchemaIds={[]}
      ysqRequested={false} ysqError="" exportCopied={false} exportEmpty handleRequestYsq={vi.fn()} handleExport={vi.fn()}
    />);
    expect((screen.getByRole('button', { name: 'Экспорт' }) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByText('В концепте пока пусто — экспортировать нечего')).toBeTruthy();
  });

  it('YSQ без прохождений: общий пустой блок, кнопка запроса и чипы схем', () => {
    const { container } = render(<ClientYSQTab
      clientData={null} selectedClient={client(7)} selfSchemaIds={['failure']} ysqSchemaIds={[]}
      ysqRequested={false} ysqError="" exportCopied={false} handleRequestYsq={vi.fn()} handleExport={vi.fn()}
    />);
    expect(screen.getByRole('heading', { name: 'Теста пока нет' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Запросить тест' })).toBeTruthy();
    expect(container.querySelector('.tk-empty-extra .pp-tag')).not.toBeNull();
  });

  it('«Задания» без заданий — общий пустой блок', () => {
    render(<ClientTasksTab detail={detailOf({ clientTasks: [], setShowAssign: vi.fn() })} onAssign={vi.fn()} />);
    expect(screen.getByRole('heading', { name: 'Заданий пока нет' })).toBeTruthy();
  });
});
