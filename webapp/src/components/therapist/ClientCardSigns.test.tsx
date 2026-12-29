// @vitest-environment jsdom
// Знаки бумажной аппликации в карточке клиента (владелец 2026-11-07: «на скрине нет
// ничего из картинок стиля»). Пустая вкладка показывает знак своей сущности рядом с
// текстом, а не одинаковую чашку: YSQ — слои, записи клиента — камешки (b30; docs/design/PAPER_MOTIFS_2026-11.md,
// «Мотив → смысл»); пустой «Обзор» — строки «+ …» без сцены (#2047). Шапка карточки — без
// картинки (PAPER, принцип 1): имя и встреча на месте, знака нет.
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ClientYSQTab } from './ClientYSQTab';
import { ClientNotesTab } from './ClientNotesTab';
import { ClientHeader } from './ClientHeader';
import type { TherapyClientSummary } from '../../api';
import { paperSignName } from '../../test-support/paperSign';
import { makeClientDetail } from './clientDetail.test-helpers';

beforeEach(() => { window.innerWidth = 1024; });
afterEach(cleanup);

const offline = { telegramId: -1, urlCode: 'nnnnnnnb', offline: true, name: 'Анна', clientAlias: null, streak: 0, meetingDays: [], nextSession: null, therapyStartDate: null } as unknown as TherapyClientSummary;
const online = { ...offline, telegramId: 7, urlCode: 'aaaaaaah', offline: false } as unknown as TherapyClientSummary;
const emptySign = (root: HTMLElement) => paperSignName(root.querySelector('.tk-empty-art svg.pp-art'));

const ysq = (client: TherapyClientSummary) => render(
  <ClientYSQTab clientData={null} selectedClient={client} selfSchemaIds={[]} ysqSchemaIds={[]}
    ysqRequested={false} ysqError="" exportCopied={false} handleRequestYsq={vi.fn()} handleExport={vi.fn()} />,
);

describe('пустые вкладки карточки клиента: знак сущности и текст', () => {
  it('тест на схемы у офлайн-клиента без прохождений: вкладки нет, пустого блока тоже', () => {
    expect(ysq(offline).container.innerHTML).toBe('');
  });

  it('тест на схемы у клиента в приложении: слои, заголовок и кнопка запроса', () => {
    const { container } = ysq(online);
    expect(emptySign(container)).toBe('Layers');
    expect(screen.getByRole('heading', { name: 'Теста пока нет' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Запросить тест' })).toBeTruthy();
  });

  it('«Записи» без единой записи: камешки и текст', () => {
    const { container } = render(<ClientNotesTab clientDiary={[]} clientModeNotesData={[]} clientSchemaNotesData={[]} onAssign={vi.fn()} />);
    expect(emptySign(container)).toBe('Pebbles');
    expect(screen.getByRole('heading', { name: 'Записей пока нет' })).toBeTruthy();
    // Пустой ответ сервера бывает и при закрытом доступе — не утверждать, что клиент не писал.
    expect(screen.getByText(/В дневниках пока пусто или доступ к ним закрыт/)).toBeTruthy();
  });
});

describe('шапка карточки клиента', () => {
  it('имя, встреча и вкладки; ни картинок, ни плашки «офлайн»', () => {
    const client = { ...offline, nextSession: '2099-11-11T09:00', meetingDays: [3] } as unknown as TherapyClientSummary;
    const detail = makeClientDetail({ selectedClient: client, clientTab: 'mode_map' });
    const { container } = render(<MemoryRouter><ClientHeader selectedClient={client} detail={detail} switchView={vi.fn()} /></MemoryRouter>);
    expect(screen.getByRole('heading', { level: 1, name: 'Анна' })).toBeTruthy();
    expect(screen.queryByText('офлайн')).toBeNull();
    expect(container.querySelector('.tk-when')!.textContent).toMatch(/11 ноя.*, 09:00$/);
    expect(screen.getByRole('tab', { name: 'Карты' }).getAttribute('aria-selected')).toBe('true');
    expect(container.querySelector('.tk-head svg.pp-art')).toBeNull();
  });
});
