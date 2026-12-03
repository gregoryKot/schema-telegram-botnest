// @vitest-environment jsdom
// «Обзор» карточки клиента: три группы (верх → работа → формула), схемы и режимы — строкой на группу (TermGroups,
// как в «Главном»), у записи — знак типа и тип тихой подписью; ссылок на соседние вкладки нет.
import { useState } from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, cleanup, within, fireEvent } from '@testing-library/react';
import { ClientOverviewTab } from './ClientOverviewTab';
import type { ClientDetail } from './clientSheetTypes';
import type { TherapyClientSummary } from '../../api';
import { SCHEMA_DOMAINS } from '../../schemaTherapyData';
import { makeClientDetail } from './clientDetail.test-helpers';

afterEach(cleanup);

const client = { telegramId: -1, name: 'Анна', streak: 0, meetingDays: [], nextSession: null } as unknown as TherapyClientSummary;
const detailOf = makeClientDetail;

describe('ClientOverviewTab', () => {
  it('цель, заметка, записи, схемы и режимы — h2; группы в DOM: верх → работа → формула; ссылок-дублей вкладок нет', () => {
    const { container } = render(
      <ClientOverviewTab selectedClient={client} detail={detailOf({
        localConcept: { goals: 'Меньше самокритики' },
        activeSchemaIds: ['abandonment', 'emotional_deprivation'],
        activeModeIds: ['vulnerable_child'],
        notes: [{ id: 1, therapistId: 1, clientId: -1, date: '2026-10-20', text: 'Текст заметки', createdAt: '2026-10-20T10:00:00Z' }],
        clientDiary: [{ type: 'gratitude', date: '2026-10-21', excerpt: 'Спасибо за день' }],
      })} />,
    );
    const ov = container.querySelector('.tk-ov') as HTMLElement;
    expect(Array.from(ov.children).map((c) => c.className.split(' ')[0])).toEqual(['ov2-top', 'ov2-work', 'ov2-formula']);
    // Сайдбар (.tk-side) разберёт следующий PR — его заголовки здесь не считаются.
    const heads = (sel: string) => within(ov.querySelector(sel) as HTMLElement).getAllByRole('heading', { level: 2 }).filter((h) => !h.closest('.tk-side')).map((h) => h.textContent);
    expect(heads('.ov2-top')).toEqual(['Цель терапии']);
    expect(heads('.ov2-work')).toEqual(['Заметка сессии', 'Что было сделано', 'Последние записи']);
    expect(heads('.ov2-formula')).toEqual(['Схемы · 2', 'Режимы · 1']);
    for (const name of ['Открыть концептуализацию →', 'Редактировать →', 'Все заметки →']) expect(screen.queryByText(name)).toBeNull();
    expect(ov.querySelector('.ds-card, .ds-dot, .tone-tint, .tone-fill, .ds-chip')).toBeNull();
    // Цель — заметка между линиями, без листа бумаги.
    const goal = screen.getByText('Меньше самокритики');
    expect(goal.className).toBe('tk-text');
    expect(goal.closest('.pp-block--note')).not.toBeNull();
    // Схемы: строка на домен — подпись группы и названия, счётчика группы нет.
    const domain = screen.getByText('Нарушение связи и отвержение').closest('.tg-row') as HTMLElement;
    expect(domain.querySelectorAll('li')).toHaveLength(2);
    expect(within(screen.getByText('Режимы · 1').closest('section') as HTMLElement).getByText('Детские режимы').closest('.tg-row')!.textContent).toContain('Уязвимый Ребёнок');
    // Записи: знак типа, заголовок, фрагмент и дата.
    const row = ov.querySelector('.tk-entry') as HTMLElement;
    expect(row.querySelector('.pp-row-art svg')).toBeTruthy();
    expect(row.querySelector('.ds-list-title')!.textContent).toBe('Благодарность');
    expect(row.querySelector('.tk-entry-type')).toBeNull();
    expect(row.querySelector('.tk-entry-excerpt')!.textContent).toBe('Спасибо за день');
    expect(row.querySelector('.tk-entry-date')).toBeTruthy();
  });

  it('пустой «Обзор» — без заголовков и сцены, одна строка «Заполнить концептуализацию →»', () => {
    const setClientTab = vi.fn();
    const { container } = render(<ClientOverviewTab selectedClient={client} detail={detailOf({ setClientTab })} />);
    const col = container.querySelector('.ov2-work') as HTMLElement;
    expect(within(col).queryAllByRole('heading').filter((h) => !h.closest('.tk-side'))).toEqual([]);
    expect(container.querySelector('.ov2-top, .ov2-formula')!.childElementCount).toBe(0);
    expect(col.querySelector('svg')).toBeNull();
    fireEvent.click(within(col).getByRole('button', { name: 'Заполнить концептуализацию →' }));
    expect(setClientTab).toHaveBeenCalledWith('concept');
  });

  // Раскрытие «О клиенте» живёт в detail (его пишет «⋯» шапки), поэтому здесь detail — с настоящим состоянием.
  const Stateful = ({ c }: { c: TherapyClientSummary }) => {
    const [opened, setOpened] = useState<ClientDetail['memoOpenedFor']>(null);
    return <ClientOverviewTab selectedClient={c} detail={detailOf({ memoOpenedFor: opened, setMemoOpenedFor: setOpened })} />;
  };

  it('заметка раскрыта в detail — поле «О клиенте» есть; стёрли и сохранили — остаётся раскрытым', () => {
    const withMemo = { ...client, memo: 'Работает врачом' } as unknown as TherapyClientSummary;
    const { rerender } = render(<Stateful c={withMemo} />);
    rerender(<Stateful c={{ ...withMemo, memo: null } as unknown as TherapyClientSummary} />);
    expect(screen.getByLabelText('О клиенте')).toBeTruthy();
  });

  it('заметка свёрнута — поля нет; шапка раскрыла её (memoOpenedFor = клиент) — поле на месте', () => {
    const { rerender } = render(<ClientOverviewTab selectedClient={client} detail={detailOf()} />);
    expect(screen.queryByLabelText('О клиенте')).toBeNull();
    rerender(<ClientOverviewTab selectedClient={client} detail={detailOf({ memoOpenedFor: client.telegramId })} />);
    expect(screen.getByLabelText('О клиенте')).toBeTruthy();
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

  it('режим со словами клиента — «Судья (Карающий Критик)»; без слов — название', () => {
    render(<ClientOverviewTab selectedClient={client} detail={detailOf({
      activeModeIds: ['punitive_critic', 'vulnerable_child'],
      localConcept: { modeLinks: [{ modeId: 'punitive_critic', alias: 'Судья' }] },
    } as unknown as Partial<ClientDetail>)} />);
    expect(screen.getByText('Судья (Карающий Критик)')).toBeTruthy();
    expect(screen.getByText('Уязвимый Ребёнок')).toBeTruthy();
  });

  it('больше десяти названий — «ещё N» раскрывает остальные', () => {
    const ids = SCHEMA_DOMAINS.flatMap((d) => d.schemas.map((x) => x.id));
    render(<ClientOverviewTab selectedClient={client} detail={detailOf({ activeSchemaIds: ids })} />);
    const sec = screen.getByText(/^Схемы · /).closest('section') as HTMLElement;
    const total = Number(screen.getByText(/^Схемы · /).textContent!.split('· ')[1]);
    expect(total).toBeGreaterThan(10);
    expect(sec.querySelectorAll('li')).toHaveLength(10);
    fireEvent.click(within(sec).getByRole('button', { name: `ещё ${total - 10}` }));
    expect(sec.querySelectorAll('li')).toHaveLength(total);
    expect(within(sec).queryByRole('button', { name: /^ещё/ })).toBeNull();
  });

  it('режимов нет — секции «Режимы» нет, схемы на месте', () => {
    render(<ClientOverviewTab selectedClient={client} detail={detailOf({ activeSchemaIds: ['abandonment'], activeModeIds: [] })} />);
    expect(screen.getByText('Схемы · 1')).toBeTruthy();
    expect(screen.queryByText(/^Режимы · /)).toBeNull();
  });
});
