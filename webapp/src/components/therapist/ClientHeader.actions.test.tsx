// @vitest-environment jsdom
// Действия карточки клиента: «+ Заметка» и «⋯» в шапке;
// «Обзор» их не повторяет; задание, приглашение и редкие действия — в «⋯», удаление — через ConfirmDialog.
import { useState } from 'react';
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { render, screen, fireEvent, cleanup, within, act } from '@testing-library/react';
import { MemoryRouter, useLocation, useNavigate, type NavigateFunction } from 'react-router-dom';
import { ClientHeader } from './ClientHeader';
import { ClientOverviewTab } from './ClientOverviewTab';
import type { ClientDetail, ClientTab } from './clientSheetTypes';
import type { TherapyClientSummary } from '../../api';
import { makeClientDetail } from './clientDetail.test-helpers';

const DESKTOP = 1024;
const PHONE = 390;
beforeEach(() => { window.innerWidth = DESKTOP; });
afterEach(cleanup);

const client = { telegramId: -1, urlCode: 'nnnnnnnb', offline: true, name: 'Анна', clientAlias: null, streak: 0, meetingDays: [], nextSession: null } as unknown as TherapyClientSummary;
const detailOf = makeClientDetail;

const renderHeader = (detail: ClientDetail) =>
  render(
    <MemoryRouter>
      <ClientHeader selectedClient={client} detail={detail} switchView={vi.fn()} />
    </MemoryRouter>,
  );
const openMenu = () => fireEvent.click(screen.getByRole('button', { name: 'Действия с карточкой' }));
const menu = () => screen.getAllByRole('menuitem').map(el => el.textContent);

describe('действия шапки', () => {
  it('в шапке — «Все клиенты», «+ Заметка» и «⋯»; «+ Задания» и метки «офлайн» нет', () => {
    const switchView = vi.fn();
    const setClientTab = vi.fn();
    render(<MemoryRouter><ClientHeader selectedClient={client} detail={detailOf({ setClientTab })} switchView={switchView} /></MemoryRouter>);
    expect(screen.queryByRole('button', { name: '+ Задание' })).toBeNull();
    expect(screen.queryByText('офлайн')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: '+ Заметка' }));
    expect(setClientTab).toHaveBeenCalledWith('sessions');
    fireEvent.click(screen.getByRole('button', { name: 'Все клиенты' }));
    expect(switchView).toHaveBeenCalledWith('list');
  });

  it('«Обзор» не повторяет «+ Заметку» и «+ Задание»', () => {
    render(<ClientOverviewTab selectedClient={client} detail={detailOf()} />, { wrapper: MemoryRouter });
    expect(screen.queryByRole('button', { name: '+ Задание' })).toBeNull();
    expect(screen.queryByRole('button', { name: '+ Заметка' })).toBeNull();
  });
});

describe('меню «⋯» шапки', () => {
  it('без аккаунта: задание, приглашение, «О клиенте»; пункт закрывает меню и зовёт свой обработчик', () => {
    const setShowAssign = vi.fn();
    const setRenamingAlias = vi.fn();
    const setAliasInput = vi.fn();
    const requestDeleteClient = vi.fn();
    renderHeader(detailOf({ setShowAssign, setRenamingAlias, setAliasInput, requestDeleteClient, exportEmpty: true }));
    expect(screen.queryByRole('menu')).toBeNull();
    openMenu();
    expect(menu()).toEqual(['Выдать задание', 'Пригласить в приложение', 'Добавить о клиенте', 'Переименовать', 'Удалить клиента']);
    fireEvent.click(screen.getByRole('menuitem', { name: 'Выдать задание' }));
    expect(setShowAssign).toHaveBeenCalledWith(true);
    openMenu();
    fireEvent.click(screen.getByRole('menuitem', { name: 'Переименовать' }));
    expect(setRenamingAlias).toHaveBeenCalledWith(true);
    expect(setAliasInput).toHaveBeenCalledWith('Анна');
    openMenu();
    fireEvent.click(screen.getByRole('menuitem', { name: 'Удалить клиента' }));
    expect(requestDeleteClient).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it('с аккаунтом вместо приглашения — запрос теста', () => {
    const setClientTab = vi.fn();
    render(<MemoryRouter><ClientHeader selectedClient={{ ...client, offline: false }} detail={detailOf({ setClientTab, exportEmpty: true })} switchView={vi.fn()} /></MemoryRouter>);
    openMenu();
    expect(menu()).toEqual(['Выдать задание', 'Добавить о клиенте', 'Запросить тест на схемы', 'Переименовать', 'Удалить клиента']);
    fireEvent.click(screen.getByRole('menuitem', { name: 'Запросить тест на схемы' }));
    expect(setClientTab).toHaveBeenCalledWith('ysq');
  });

  it('«Пригласить в приложение» раскрывает приглашение под шапкой, «Готово» сворачивает', async () => {
    renderHeader(detailOf());
    openMenu();
    fireEvent.click(screen.getByRole('menuitem', { name: 'Пригласить в приложение' }));
    const done = await screen.findByRole('button', { name: 'Готово' });
    fireEvent.click(done);
    expect(screen.queryByRole('button', { name: 'Готово' })).toBeNull();
  });

  it('фокус: «Отмена» в диалоге удаления возвращает его на «Действия с карточкой»', () => {
    function Harness() {
      const [confirming, setConfirming] = useState(false);
      return (
        <MemoryRouter>
          <ClientHeader selectedClient={client} switchView={vi.fn()}
            detail={detailOf({ confirmingDelete: confirming, requestDeleteClient: () => setConfirming(true), cancelDeleteClient: () => setConfirming(false) })} />
        </MemoryRouter>
      );
    }
    render(<Harness />);
    const more = screen.getByRole('button', { name: 'Действия с карточкой' });
    more.focus();
    fireEvent.click(more);
    fireEvent.click(screen.getByRole('menuitem', { name: 'Удалить клиента' }));
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Отмена' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Действия с карточкой' }));
  });

  it('иконок карандаша и корзины в шапке нет; пока удаление идёт, пункт недоступен', () => {
    renderHeader(detailOf({ deleteLoading: true }));
    expect(screen.queryByRole('button', { name: 'Переименовать' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Удалить клиента' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Действия с карточкой' }));
    expect((screen.getByRole('menuitem', { name: 'Удалить клиента' }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('запрос удаления ведёт к прежнему подтверждению: ConfirmDialog с кнопкой «Удалить»', () => {
    const deleteClient = vi.fn();
    renderHeader(detailOf({ confirmingDelete: true, deleteClient }));
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText('Удалить клиента «Анна»?')).toBeTruthy();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Удалить' }));
    expect(deleteClient).toHaveBeenCalled();
  });
});

// QA 2026-11: «Назад» браузера на «Удалить клиента?» уводил из карточки —
// диалог не писал запись в историю. Теперь «Назад» закрывает только диалог.
describe('подтверждение удаления и «Назад» браузера', () => {
  const nav: { go?: NavigateFunction; path?: string } = {};
  function Harness({ deleteClient = vi.fn() }: { deleteClient?: ClientDetail['deleteClient'] }) {
    const [confirming, setConfirming] = useState(true);
    nav.go = useNavigate();
    nav.path = useLocation().pathname;
    return (
      <ClientHeader selectedClient={client} switchView={vi.fn()}
        detail={detailOf({ confirmingDelete: confirming, cancelDeleteClient: () => setConfirming(false), deleteClient })} />
    );
  }
  const renderAt = (deleteClient?: ClientDetail['deleteClient']) => render(
    <MemoryRouter initialEntries={['/cabinet', '/cabinet/-1']} initialIndex={1}><Harness deleteClient={deleteClient} /></MemoryRouter>,
  );
  const back = () => act(() => { void nav.go!(-1); });

  it('«Назад» закрывает диалог, карточка остаётся на месте, удаления нет', () => {
    const deleteClient = vi.fn();
    renderAt(deleteClient);
    expect(screen.getByRole('dialog')).toBeTruthy();
    back();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(nav.path).toBe('/cabinet/-1');
    expect(deleteClient).not.toHaveBeenCalled();
    back(); // следующий «Назад» — уже из карточки, без «мёртвой» записи
    expect(nav.path).toBe('/cabinet');
  });

  it('«Удалить» снимает запись диалога и удаляет; «Отмена» — закрывает без удаления', () => {
    const deleteClient = vi.fn();
    renderAt(deleteClient);
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Удалить' }));
    expect(deleteClient).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('dialog')).toBeNull();
    back();
    expect(nav.path).toBe('/cabinet');
    cleanup();

    const other = vi.fn();
    renderAt(other);
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Отмена' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(nav.path).toBe('/cabinet/-1');
    expect(other).not.toHaveBeenCalled();
    back();
    expect(nav.path).toBe('/cabinet');
  });
});

describe('шапка: имя и встреча', () => {
  it('имя — заголовок ds-h2, без аватара; встреча — после имени; корень без модификаторов панели', () => {
    const { container } = renderHeader(detailOf());
    const name = screen.getByRole('heading', { name: 'Анна' });
    expect(name.className).toContain('ds-h2');
    expect(container.querySelector('.ds-avatar')).toBeNull();
    expect(container.querySelector('.tk-head')!.className).toBe('tk-head');
    expect(name.compareDocumentPosition(screen.getByRole('button', { name: 'Указать встречу' })) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
});

// Шапка одна на все вкладки, «Графические карты» тоже (К25): компактная шапка карт скакала по высоте при переключении.
describe('шапка одна на все вкладки', () => {
  const TABS: ClientTab[] = ['overview', 'concept', 'plan', 'mode_map', 'sessions', 'tasks', 'ysq', 'client_notes'];
  it.each(TABS)('%s — тот же класс .tk-head без модификаторов', (clientTab) => {
    renderHeader(detailOf({ clientTab }));
    expect(screen.getByRole('button', { name: 'Все клиенты' }).closest('.tk-head')!.className).toBe('tk-head');
  });
});
