// @vitest-environment jsdom
// Вкладка «Графические карты»: на телефоне — список карт с превью и просмотр карты, на компьютере — селектор с холстом.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render as rtlRender, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ModeMapTab } from './ModeMapTab';
import { MODE_MAP_PHONE_NOTE } from './ModeMapPhoneList';
const render = (ui: Parameters<typeof rtlRender>[0]) => rtlRender(ui, { wrapper: MemoryRouter }); // вкладки пишут объект в адрес (clientObjectParam)

const listModeMaps = vi.fn();
const getModeMap = vi.fn();
const reportClientError = vi.fn();
vi.mock('../../api', () => ({
  api: { listModeMaps: (...a: unknown[]) => listModeMaps(...a), getModeMap: (...a: unknown[]) => getModeMap(...a) },
  reportClientError: (...a: unknown[]) => reportClientError(...a),
}));
vi.mock('../ModeMapSelector', () => ({
  ModeMapSelector: ({ clientId }: { clientId: string }) => <div data-testid="selector">{clientId}</div>,
}));
vi.mock('../ModeMapViewer', () => ({
  ModeMapReadOnly: ({ map }: { map: { title: string } }) => <div data-testid="viewer">{map.title}</div>,
}));

const node = (id: string, type: string) => ({ id, type, position: { x: 0, y: 0 }, data: { label: id } });
const MAPS = [
  { id: 1, title: 'Режимы Анны', kind: 'concept', createdAt: '2020-11-01T10:00:00Z', updatedAt: '2020-11-27T10:00:00Z', nodes: [node('a', 'child'), node('b', 'critic')], edges: [] },
  { id: 2, title: 'Ссора с начальником', kind: 'problem', createdAt: '2020-11-01T10:00:00Z', updatedAt: '2020-11-20T10:00:00Z', nodes: [], edges: [] },
];

async function renderAt(width: number, initialMapId?: number) {
  window.innerWidth = width;
  await act(async () => { render(<ModeMapTab clientId={'42' as never} initialMapId={initialMapId} onOpenConcept={vi.fn()} />); });
}

beforeEach(() => {
  listModeMaps.mockResolvedValue(MAPS.map(({ nodes, edges: _e, ...meta }) => ({ ...meta, nodeCount: nodes.length })));
  getModeMap.mockImplementation(async (id: number) => MAPS.find(m => m.id === id));
});
afterEach(() => { cleanup(); vi.clearAllMocks(); });

describe('ModeMapTab — телефон', () => {
  it('листы карт в одну колонку: тип, название, день правки и число фигур; селектор с холстом не монтируется', async () => {
    await renderAt(390);
    expect(screen.getByText(MODE_MAP_PHONE_NOTE)).toBeTruthy();
    const cards = document.querySelectorAll('.mm2-sheet');
    expect(cards).toHaveLength(2);
    expect(screen.getByRole('region', { name: 'Карты' }).querySelector('.tcp-blank-h small')?.textContent).toBe('2');
    expect(cards[0].querySelector('small')!.textContent).toMatch(/^сохранено 27 ноя.* · 2 фигуры$/);
    expect(getModeMap).not.toHaveBeenCalled(); // число фигур — из списка, без карты целиком на каждую строку
    expect(screen.queryByRole('button', { name: /Новая карта/ })).toBeNull();
    expect(screen.queryByTestId('selector')).toBeNull();
  });

  it('тап открывает карту только для чтения, «Все карты» возвращает к списку', async () => {
    await renderAt(390);
    await act(async () => { fireEvent.click(screen.getByText('Ссора с начальником')); });
    expect(getModeMap).toHaveBeenCalledWith(2);
    expect(screen.getByTestId('viewer').textContent).toBe('Ссора с начальником');
    expect(screen.getByRole('heading', { name: 'Ссора с начальником' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Все карты' }));
    expect(screen.queryByTestId('viewer')).toBeNull();
    expect(document.querySelectorAll('.mm2-sheet')).toHaveLength(2);
  });

  it('карта из ссылки (initialMapId) открывается сразу', async () => {
    await renderAt(390, 1);
    expect(screen.getByTestId('viewer').textContent).toBe('Режимы Анны');
  });

  it('карта не открылась — отказ словами и путь назад к списку', async () => {
    getModeMap.mockRejectedValue(new Error('offline'));
    await renderAt(390, 1);
    expect(screen.getByRole('alert').textContent).toMatch(/Карты.не.загрузились/);
    fireEvent.click(screen.getByRole('button', { name: 'Все карты' }));
    expect(document.querySelectorAll('.mm2-sheet')).toHaveLength(2);
  });

  it('карт нет — пустой блок; сбой — отказ словами, а не пустота', async () => {
    listModeMaps.mockResolvedValue([]);
    await renderAt(390);
    expect(screen.getByText(/Карты рисуют на компьютере/)).toBeTruthy();
    cleanup();
    listModeMaps.mockRejectedValue(new Error('offline'));
    await renderAt(390);
    expect(screen.getByRole('alert').textContent).toMatch(/Карты.не.загрузились/);
    expect(reportClientError).toHaveBeenCalledWith(expect.objectContaining({ section: 'modeMap.phoneList' })); // экран-тупик шлёт отчёт
  });
});

describe('ModeMapTab — компьютер', () => {
  it('селектор карт, списка нет', async () => {
    await renderAt(1200);
    expect(screen.getByTestId('selector').textContent).toBe('42');
    expect(screen.queryByText(MODE_MAP_PHONE_NOTE)).toBeNull();
    expect(listModeMaps).not.toHaveBeenCalled();
  });
});
