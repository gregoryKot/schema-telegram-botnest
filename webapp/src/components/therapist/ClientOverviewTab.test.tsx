// @vitest-environment jsdom
// «Обзор» карточки клиента (#906; живая бумага — b30): цель — заметка между линиями, схемы — строка на домен
// текстом, режимы — строкой со знаком группы (SelectedModes) — оба как в «Концептуализации»; у записи — знак типа (noteLook) и тип тихой подписью вместо плашки; редкие действия — один ряд внизу.
// «Карта режимов» показывает режимы из концептуализации, поэтому «Редактировать →»
// ведёт туда, где их правят, — во вкладку «Концептуализация», а не на холст
// (QA 2026-10-26: ссылка открывала пустой холст).
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, cleanup, within, fireEvent } from '@testing-library/react';
import { ClientOverviewTab } from './ClientOverviewTab';
import type { ClientDetail } from './clientSheetTypes';
import type { TherapyClientSummary } from '../../api';
import { makeClientDetail } from './clientDetail.test-helpers';

afterEach(cleanup);

const client = { telegramId: -1, name: 'Анна', streak: 0, meetingDays: [], nextSession: null } as unknown as TherapyClientSummary;
const detailOf = makeClientDetail;

describe('ClientOverviewTab', () => {
  it('цель, схемы, режимы, заметка и записи — подписи-заголовки h2; схемы — строкой на домен, режимы — строкой без бумаги', () => {
    const { container } = render(
      <ClientOverviewTab selectedClient={client} detail={detailOf({
        localConcept: { goals: 'Меньше самокритики' },
        activeSchemaIds: ['abandonment', 'emotional_deprivation'],
        activeModeIds: ['vulnerable_child'],
        notes: [{ id: 1, therapistId: 1, clientId: -1, date: '2026-10-20', text: 'Текст заметки', createdAt: '2026-10-20T10:00:00Z' }],
        clientDiary: [{ type: 'gratitude', date: '2026-10-21', excerpt: 'Спасибо за день' }],
      })} />,
    );
    const col = container.querySelector('.tk-col') as HTMLElement;
    expect(within(col).getAllByRole('heading', { level: 2 }).map(h => h.textContent)).toEqual(['Цель терапии', 'Активные схемы', 'Карта режимов', 'Заметка сессии', 'Что было сделано', 'Последние записи']);
    // Белых карточек с рамкой и цветных точек больше нет.
    expect(col.querySelector('.ds-card, .ds-dot, .tone-tint, .tone-fill, .ds-chip')).toBeNull();
    // Цель — заметка между линиями, без листа бумаги.
    const goal = screen.getByText('Меньше самокритики');
    expect(goal.className).toBe('tk-text');
    expect(goal.closest('.pp-block--note')).not.toBeNull();
    expect(goal.closest('.pp-paper')).toBeNull();
    // Схемы: один домен — одна строка: тихая подпись и названия через «·», без листа и знака; счётчик — в шапке секции.
    expect(screen.getByText('2 в работе').className).toBe('ds-sub');
    const domain = screen.getByText('Нарушение связи и отвержение').closest('.tcp-sch-dom') as HTMLElement;
    expect(Array.from(domain.querySelectorAll('li')).map(li => li.textContent)).toHaveLength(2);
    expect(domain.querySelector('.tcp-sch-n')!.textContent).toBe('2');
    expect(domain.textContent).not.toContain('·');
    expect(domain.closest('section')!.querySelector('.sg-group, svg')).toBeNull();
    // Режимы: строка SelectedModes (как в «Концептуализации»), групп на бумаге нет.
    const modes = screen.getByText('Карта режимов').closest('section') as HTMLElement;
    expect(modes.querySelector('.sg-group')).toBeNull();
    expect(within(modes).getByText('Детские режимы').closest('.tcp-sch-dom')!.textContent).toContain('Уязвимый Ребёнок');
    expect(screen.queryByText('—')).toBeNull();
    expect(within(modes).getByRole('button', { name: 'Редактировать →' }).className).toBe('ds-link');
    // Записи: знак типа, заголовок, фрагмент и дата; у благодарности тип называет заголовок — тихой подписи
    // «Благодарность» под ним нет, иначе слово стоит дважды подряд.
    const row = col.querySelector('.tk-entry') as HTMLElement;
    expect(row.querySelector('.pp-row-art svg')).toBeTruthy();
    expect(row.querySelector('.ds-list-title')!.textContent).toBe('Благодарность');
    expect(row.querySelector('.tk-entry-type')).toBeNull();
    expect(row.querySelector('.tk-entry-excerpt')!.textContent).toBe('Спасибо за день');
    expect(row.querySelector('.tk-entry-date')).toBeTruthy();
  });

  it('пустой «Обзор» — один ряд действий без заголовков и сцены; «+ Добавить о клиенте» раскрывает поле и уходит из ряда', () => {
    const setClientTab = vi.fn();
    const { container } = render(<ClientOverviewTab selectedClient={client} detail={detailOf({ setClientTab })} />);
    const col = container.querySelector('.tk-col') as HTMLElement;
    // Заметку можно оставить до первой концептуализации; подпись «О клиенте» над строкой — дубль, её нет.
    expect(within(col).queryAllByRole('heading')).toEqual([]);
    expect(col.querySelector('svg')).toBeNull();
    const acts = col.querySelector('.tk-acts') as HTMLElement;
    expect(col.children.length).toBe(1);
    expect(within(acts).getAllByRole('button').map(b => b.textContent)).toEqual(['+ Заполнить концептуализацию', '+ Добавить о клиенте', 'Экспорт концепта']);
    within(acts).getByRole('button', { name: '+ Заполнить концептуализацию' }).click();
    expect(setClientTab).toHaveBeenCalledWith('concept');
    fireEvent.click(within(acts).getByRole('button', { name: '+ Добавить о клиенте' }));
    expect(document.activeElement).toBe(screen.getByLabelText('О клиенте'));
    expect(within(acts).queryByRole('button', { name: '+ Добавить о клиенте' })).toBeNull();
  });

  it('заметку стёрли и сохранили — поле остаётся раскрытым, «+ Добавить о клиенте» не возвращается', () => {
    const withMemo = { ...client, memo: 'Работает врачом' } as unknown as TherapyClientSummary;
    const { rerender } = render(<ClientOverviewTab selectedClient={withMemo} detail={detailOf()} />);
    rerender(<ClientOverviewTab selectedClient={{ ...withMemo, memo: null } as unknown as TherapyClientSummary} detail={detailOf()} />);
    expect(screen.getByLabelText('О клиенте')).toBeTruthy();
    expect(screen.queryByRole('button', { name: '+ Добавить о клиенте' })).toBeNull();
  });

  it('ряд действий: онлайн-клиенту — тест на схемы, офлайн — нет; пустой концепт — без экспорта; заметка есть — без «Добавить»', () => {
    const setClientTab = vi.fn();
    const online = { ...client, telegramId: 7, memo: 'Работает врачом' } as unknown as TherapyClientSummary;
    const { container } = render(<ClientOverviewTab selectedClient={online} detail={detailOf({ setClientTab, exportEmpty: true, activeSchemaIds: ['abandonment'] })} />);
    const names = () => within(container.querySelector('.tk-acts') as HTMLElement).getAllByRole('button').map(b => b.textContent);
    expect(names()).toEqual(['Запросить тест на схемы']);
    fireEvent.click(screen.getByRole('button', { name: 'Запросить тест на схемы' }));
    expect(setClientTab).toHaveBeenCalledWith('ysq');
    cleanup();
    // Офлайн-клиент с заметкой и пустым концептом: пунктов нет — нет и ряда.
    const offline = { ...client, memo: 'Работает врачом' } as unknown as TherapyClientSummary;
    const empty = render(<ClientOverviewTab selectedClient={offline} detail={detailOf({ exportEmpty: true, activeSchemaIds: ['abandonment'] })} />);
    expect(empty.container.querySelector('.tk-acts')).toBeNull();
  });

  it('«Что было сделано»: пункт итогов и отметка «Делали сегодня» за тот же день — один раз; режим со словами клиента; «Журнал →» ведёт в «Задания»', () => {
    const setClientTab = vi.fn();
    const work = (id: string) => [{ id, kind: 'technique', refId: 'chairwork', modeIds: ['punitive_critic'], schemaIds: ['abandonment'], needIds: [], fields: {} }];
    render(<ClientOverviewTab selectedClient={client} detail={detailOf({
      setClientTab,
      notes: [{ id: 2, date: '2026-11-08', text: '', work: work('w2') }, { id: 1, date: '2026-11-01', text: 'Текст', work: work('w1') }],
      notesPage: { notes: [{ id: 2, date: '2026-11-08', text: '', work: work('w2') }, { id: 1, date: '2026-11-01', text: 'Текст', work: work('w1') }], total: 2 },
      localConcept: { modeLinks: [{ modeId: 'punitive_critic', alias: 'Судья', done: [{ techniqueId: 'chairwork', day: '2026-11-08' }] }] },
    } as unknown as Partial<ClientDetail>)} />);
    const block = screen.getByText('Что было сделано').closest('section') as HTMLElement;
    const row = block.querySelector('.tk-done-row') as HTMLElement;
    expect(block.querySelectorAll('.tk-done-row').length).toBe(1);
    expect(row.textContent).toContain('Работа со стульями');
    expect(row.textContent).toContain('2 раза · последний — ');
    expect(within(block).getByText('Судья (Карающий Критик) — 2 раза')).toBeTruthy();
    expect(within(block).getByText('Покинутость / Нестабильность — 2 раза')).toBeTruthy();
    expect(within(block).queryByText('Потребности')).toBeNull();
    fireEvent.click(within(block).getByRole('button', { name: 'Журнал →' }));
    expect(setClientTab).toHaveBeenCalledWith('tasks');
  });

  it('«Что было сделано» без пунктов и отметок — тихая строка, без цифр и ссылки', () => {
    render(<ClientOverviewTab selectedClient={client} detail={detailOf({ notes: [{ id: 1, date: '2026-10-20', text: 'Текст' }] } as unknown as Partial<ClientDetail>)} />);
    const block = screen.getByText('Что было сделано').closest('section') as HTMLElement;
    expect(block.textContent).toContain('пока пусто');
    expect(block.querySelector('.tk-card-head')).toBeNull();
    expect(block.querySelector('.tk-done-row, .tk-done-with')).toBeNull();
    expect(within(block).queryByRole('button')).toBeNull();
  });

  it('«Карта режимов» → «Редактировать →» открывает концептуализацию, а не холст', () => {
    const setClientTab = vi.fn();
    render(<ClientOverviewTab selectedClient={client} detail={detailOf({ setClientTab, activeModeIds: ['vulnerable_child', 'punitive_critic'] })} />);
    fireEvent.click(screen.getByText('Редактировать →'));
    expect(setClientTab).toHaveBeenCalledWith('concept');
    expect(setClientTab).not.toHaveBeenCalledWith('mode_map');
  });

  it('режимов нет — «Карты режимов» нет, схемы на месте', () => {
    render(<ClientOverviewTab selectedClient={client} detail={detailOf({ activeSchemaIds: ['abandonment'], activeModeIds: [] })} />);
    expect(screen.getByText('Активные схемы')).toBeTruthy();
    expect(screen.queryByText('Карта режимов')).toBeNull();
  });
});
