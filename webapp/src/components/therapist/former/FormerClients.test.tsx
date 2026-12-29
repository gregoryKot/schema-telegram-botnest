// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { FormerClientsEntry } from './FormerClientsEntry';
import { useFormerClients } from './useFormerClients';
import { formerSummary } from './formerClientsModel';
import { CABINET_FORMER_CLIENTS_OPEN_EVENT } from '../../../../../shared/src/share/analytics';

vi.mock('../../../api', () => ({
  api: {
    listFormerClients: vi.fn(), trackEvent: vi.fn(),
    getFormerNotes: vi.fn(), getFormerConcept: vi.fn(), getFormerModeMaps: vi.fn(), getFormerPlan: vi.fn(), getFormerPath: vi.fn(),
  },
}));
import { api } from '../../../api';
const m = api as unknown as Record<string, ReturnType<typeof vi.fn>>;

const anna = { telegramId: 7, urlCode: 'abc', name: 'Анна', clientAlias: null, endedAt: '2026-11-12T10:00:00.000Z' };
function Host() { const { list, retry } = useFormerClients(); return <FormerClientsEntry list={list} retry={retry} />; }
const mount = () => render(<MemoryRouter><Host /></MemoryRouter>);

beforeEach(() => {
  m.listFormerClients.mockResolvedValue({ clients: [anna] });
  m.getFormerNotes.mockResolvedValue({ notes: [{ id: 1, date: '2026-10-01', text: 'Говорили про Критика', createdAt: '2026-10-01T10:00:00Z' }], total: 1 });
  m.getFormerConcept.mockResolvedValue(null);
  m.getFormerModeMaps.mockResolvedValue([{ id: 3, title: 'Карта проблемы' }]);
  m.getFormerPlan.mockResolvedValue([]);
  m.getFormerPath.mockResolvedValue({ path: null });
});
afterEach(() => { cleanup(); vi.clearAllMocks(); });

describe('бывшие клиенты', () => {
  it('пустой список — входа нет', async () => {
    m.listFormerClients.mockResolvedValue({ clients: [] });
    mount();
    await waitFor(() => expect(m.listFormerClients).toHaveBeenCalled());
    await Promise.resolve();
    expect(screen.queryByText(/Бывшие клиенты/)).toBeNull();
  });

  it('плитка: число и кто ушёл; список, событие и карточка только на чтение', async () => {
    mount();
    const entry = await screen.findByRole('button', { name: /Бывшие клиенты/ });
    expect(entry.textContent).toBe('Бывшие клиенты\u00a0· 1Анна\u00a0· до 12 ноября');
    fireEvent.click(entry);
    expect(m.trackEvent).toHaveBeenCalledWith(CABINET_FORMER_CLIENTS_OPEN_EVENT);
    expect(m.trackEvent).toHaveBeenCalledTimes(1);
    expect(await screen.findByText(/Связь завершилась: 12/)).toBeTruthy();
    expect(screen.getByRole('button', { name: /^Анна/ }).querySelector('.sign-plate .tc-letter')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /^Анна/ }));
    expect(await screen.findByText('Говорили про Критика')).toBeTruthy();
    expect(screen.getByText('Карта проблемы')).toBeTruthy();
    // Только закрытие: ни одной кнопки записи.
    const names = screen.getAllByRole('button').map(b => b.textContent);
    expect(screen.getByRole('button', { name: 'Закрыть' })).toBeTruthy();
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(names.some(n => /Сохранить|Добавить|Удалить|Изменить/.test(n ?? ''))).toBe(false);
  });

  it('страница архива: заголовок с числом, «Назад» закрывает её', async () => {
    mount();
    fireEvent.click(await screen.findByRole('button', { name: /Бывшие клиенты/ }));
    expect(await screen.findByRole('heading', { name: 'Бывшие клиенты\u00a0· 1' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Назад' }));
    await waitFor(() => expect(screen.queryByRole('heading', { name: /Бывшие клиенты/ })).toBeNull());
  });

  it('сбой загрузки записей — сообщение с повтором, не «пусто»', async () => {
    m.getFormerNotes.mockRejectedValueOnce(new Error('x'));
    mount();
    fireEvent.click(await screen.findByRole('button', { name: /Бывшие клиенты/ }));
    fireEvent.click(await screen.findByRole('button', { name: /^Анна/ }));
    expect(await screen.findByText(/Не удалось загрузить записи/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Повторить' }));
    expect(await screen.findByText('Говорили про Критика')).toBeTruthy();
  });

  it('сбой списка — вход с повтором внутри', async () => {
    m.listFormerClients.mockRejectedValueOnce(new Error('x'));
    mount();
    fireEvent.click(await screen.findByRole('button', { name: /Бывшие клиенты/ }));
    expect(await screen.findByText(/Не удалось загрузить список/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Повторить' }));
    expect(await screen.findByText(/Связь завершилась/)).toBeTruthy();
  });
});

describe('formerSummary', () => {
  const c = (name: string, endedAt: string | null = null) => ({ name, clientAlias: null, endedAt });
  it('один — имя и дата; без даты — имя; двое — имена; больше — «ещё N»', () => {
    expect(formerSummary([])).toBe('');
    expect(formerSummary([c('Ирина', '2026-11-14T09:00:00Z')])).toBe('Ирина\u00a0· до 14 ноября');
    expect(formerSummary([c('Ирина')])).toBe('Ирина');
    expect(formerSummary([c('Ирина'), c('Олег')])).toBe('Ирина, Олег');
    expect(formerSummary([c('Ирина'), c('Олег'), c('Вера'), c('Юра')])).toBe('Ирина, Олег\u00a0· ещё\u00a02');
  });
});
