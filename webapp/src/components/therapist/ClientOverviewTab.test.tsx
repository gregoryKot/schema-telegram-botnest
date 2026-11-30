// @vitest-environment jsdom
// «Обзор» карточки клиента (#906; живая бумага — b30): цель — лист соломы, схемы и режимы — группы на бумаге
// домена и группы режимов со своим знаком (SignGroup, как у клиента в «Моих паттернах»), без цветных
// квадратиков-буллетов; пустые группы режимов не рисуются; заметка и записи — белые листы, у записи — знак
// типа (noteLook) и тип тихой подписью вместо плашки; пустой «Обзор» — сцена и одна кнопка.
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
  it('цель, схемы, режимы, заметка и записи — подписи-заголовки h2; группы — бумага со знаком, без точек тона', () => {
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
    expect(within(col).getAllByRole('heading', { level: 2 }).map(h => h.textContent)).toEqual(['Цель терапии', 'О клиенте', 'Активные схемы', 'Карта режимов', 'Заметка сессии', 'Что было сделано', 'Последние записи']);
    // Белых карточек с рамкой и цветных точек больше нет.
    expect(col.querySelector('.ds-card, .ds-dot, .tone-tint, .tone-fill, .ds-chip')).toBeNull();
    // Цель — заметка между линиями, без листа бумаги.
    const goal = screen.getByText('Меньше самокритики');
    expect(goal.className).toBe('tk-text');
    expect(goal.closest('.pp-block.tk-goal')).not.toBeNull();
    expect(goal.closest('.pp-paper')).toBeNull();
    // Схемы: один домен — лист его бумаги со знаком, две строки; счётчик — в шапке секции.
    expect(screen.getByText('2 в работе').className).toBe('ds-sub');
    const domain = screen.getByText('Нарушение связи и отвержение').closest('.sg-group') as HTMLElement;
    expect(domain.style.getPropertyValue('--h')).toBe('28');
    expect(domain.querySelector('.sg-sign svg')).toBeTruthy();
    expect(domain.querySelectorAll('.tk-item').length).toBe(2);
    // Режимы: только группа с активными режимами, бумага группы.
    const modes = screen.getByText('Карта режимов').closest('section') as HTMLElement;
    expect(modes.querySelectorAll('.sg-group').length).toBe(1);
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

  it('пустой «Обзор» — сцена, текст и одно действие «Открыть концептуализацию»', () => {
    const setClientTab = vi.fn();
    const { container } = render(<ClientOverviewTab selectedClient={client} detail={detailOf({ setClientTab })} />);
    const col = container.querySelector('.tk-col') as HTMLElement;
    // Лист «О клиенте» виден и у пустого клиента строкой «Добавить о клиенте»: заметку можно оставить до первой концептуализации.
    expect(within(col).getAllByRole('heading').map(h => h.textContent)).toEqual(['О клиенте']);
    expect(col.querySelector('.tk-empty-scene svg.scn')).toBeTruthy();
    expect(col.querySelector('.tk-empty-text')!.textContent).toContain('концептуализацию');
    expect(within(col).getAllByRole('button').map(b => b.textContent)).toEqual(['+ Добавить о клиенте', 'Открыть концептуализацию']);
    within(col).getByRole('button', { name: 'Открыть концептуализацию' }).click();
    expect(setClientTab).toHaveBeenCalledWith('concept');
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
    expect(block.textContent).toContain('Пока пусто');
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
});
