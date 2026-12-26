// @vitest-environment jsdom
// Стопка листов справочника: связанный лист ложится поверх, «Назад» возвращает к прежнему на той же вкладке,
// уже открытый лист второй раз не кладётся, клиент с одного листа на другой не переходит.
import { describe, it, expect, vi, beforeAll, beforeEach } from 'vitest';
import { act, fireEvent, render, renderHook, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { loadGuide } from '../../../../../shared/src/therapy/conceptGraph/guideLoader';
import { GuideReference } from '../../../sections/guide/GuideReference';
import { useGuideStack } from './useGuideStack';

const h = vi.hoisted(() => ({
  getConceptIndex: vi.fn(), getTherapyClients: vi.fn(), trackEvent: vi.fn(),
  getGuideMarks: vi.fn(() => Promise.resolve({ marks: [] })), getTherapyPlan: vi.fn(() => Promise.resolve([])),
}));
vi.mock('../../../api', () => ({ api: h, reportClientError: vi.fn() }));

beforeAll(async () => { await loadGuide(); }, 30_000);
beforeEach(() => {
  localStorage.clear(); // «Справочник» помнит вкладку и группу
  h.getConceptIndex.mockResolvedValue({ clients: [{ urlCode: 'aaaaaaah', modeIds: ['vulnerable_child'], schemaIds: ['abandonment'], concernIds: [] }] });
  h.getTherapyClients.mockResolvedValue([{ telegramId: 7, urlCode: 'aaaaaaah', name: 'Анна' }]);
});

const SLOW = { timeout: 8000 };
const dialog = (name: string) => screen.findByRole('dialog', { name }, SLOW);
const openMode = async () => {
  render(<MemoryRouter><GuideReference onRetry={() => {}} /></MemoryRouter>);
  fireEvent.click(await screen.findByRole('button', { name: /^Детские режимы/ }, SLOW));
  fireEvent.click(screen.getByRole('button', { name: /^Уязвимый Ребёнок/ }));
  return dialog('Уязвимый Ребёнок');
};
const firstSchema = (sheet: HTMLElement) => within(sheet).getByRole('region', { name: 'Схемы' }).querySelector<HTMLElement>('.ds-list-row')!;

describe('связанный лист поверх прежнего', () => {
  it('режим → схема: у схемы «Назад», он возвращает к режиму; у первого листа — «Закрыть» и в список', async () => {
    const mode = await openMode();
    expect(within(mode).getByRole('button', { name: 'Закрыть' })).toBeTruthy();
    const row = firstSchema(mode);
    const name = row.querySelector('.ds-list-title')?.firstChild?.textContent ?? '';
    fireEvent.click(row);
    const schema = await dialog(name);
    fireEvent.click(within(schema).getByRole('button', { name: 'Назад' }));
    await waitFor(() => expect(screen.queryByRole('dialog', { name })).toBeNull());
    expect(screen.getByRole('dialog', { name: 'Уязвимый Ребёнок' })).toBe(mode); // тот же лист, а не открытый заново
    fireEvent.click(within(mode).getByRole('button', { name: 'Закрыть' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('вкладка прежнего листа не теряется', async () => {
    const mode = await openMode();
    fireEvent.click(within(mode).getByRole('tab', { name: 'На сессии' }));
    fireEvent.click(within(mode).getAllByRole('button', { name: /^Рескриптинг в воображении/ })[0]);
    fireEvent.click(within(await dialog('Рескриптинг в воображении')).getByRole('button', { name: 'Назад' }));
    await waitFor(() => expect(screen.getAllByRole('dialog')).toHaveLength(1));
    expect(within(mode).getByRole('tab', { name: 'На сессии' }).getAttribute('aria-selected')).toBe('true');
  });

  it('режим → запрос → тот же режим: лист запроса закрывается, режим один, второе открытие не считается', async () => {
    const mode = await openMode();
    fireEvent.click(within(mode).getByRole('region', { name: 'Запросы' }).querySelector<HTMLElement>('.ds-list-row')!);
    await waitFor(() => expect(screen.getAllByRole('dialog')).toHaveLength(2));
    const concern = screen.getAllByRole('dialog')[1];
    const all = within(concern).queryAllByRole('button', { name: /^Показать все/ });
    all.forEach((b) => fireEvent.click(b));
    const opened = () => h.trackEvent.mock.calls.filter(([e]) => e === 'cabinet_guide_mode_open').length;
    const before = opened();
    const row = [...concern.querySelectorAll<HTMLElement>('.ds-list-row')].find((b) => b.querySelector('.ds-list-title')?.textContent?.startsWith('Уязвимый Ребёнок'));
    fireEvent.click(row!);
    await waitFor(() => expect(screen.getAllByRole('dialog')).toEqual([mode]));
    expect(opened()).toBe(before);
  });

  it('клиент выбран на листе — на связанном листе и после возврата его нет', async () => {
    const mode = await openMode();
    fireEvent.click(await within(mode).findByRole('button', { name: 'Анна' }));
    expect(await within(mode).findByText('Для клиента: Анна')).toBeTruthy();
    fireEvent.click(firstSchema(mode));
    await waitFor(() => expect(screen.getAllByRole('dialog')).toHaveLength(2));
    await waitFor(() => expect(screen.queryByText('Для клиента: Анна')).toBeNull());
  });
});

describe('useGuideStack', () => {
  const kinds = (s: { kind: string; id: string }[]) => s.map((e) => `${e.kind}:${e.id}`);

  it('лист, уже лежащий в стопке, не дублируется: закрывается то, что над ним', () => {
    const { result } = renderHook(() => useGuideStack());
    act(() => { result.current.start({ kind: 'mode', id: 'a' }); });
    act(() => { result.current.push({ kind: 'schema', id: 'b' }); });
    act(() => { result.current.push({ kind: 'technique', id: 'c' }); });
    const back = vi.fn();
    result.current.stack[1].back.current = back;
    act(() => { expect(result.current.push({ kind: 'mode', id: 'a' })).toBe(false); });
    expect(back).toHaveBeenCalledTimes(1);
    expect(kinds(result.current.stack)).toEqual(['mode:a', 'schema:b', 'technique:c']);
  });

  it('закрытие снимает лист и всё над ним, чужой и снятый ключ — ничего; start начинает заново', () => {
    const { result } = renderHook(() => useGuideStack());
    act(() => { result.current.start({ kind: 'mode', id: 'a' }); });
    act(() => { result.current.push({ kind: 'schema', id: 'b' }); });
    act(() => { result.current.push({ kind: 'note', id: 'c' }); });
    const [, b, c] = result.current.stack;
    act(() => { result.current.close(b.key); result.current.close(c.key); });
    expect(kinds(result.current.stack)).toEqual(['mode:a']);
    act(() => { result.current.start({ kind: 'phase', id: 'p' }); result.current.close(b.key); });
    expect(kinds(result.current.stack)).toEqual(['phase:p']);
    act(() => { result.current.replace(result.current.stack[0].key, 'q'); });
    expect(kinds(result.current.stack)).toEqual(['phase:q']);
  });
});
