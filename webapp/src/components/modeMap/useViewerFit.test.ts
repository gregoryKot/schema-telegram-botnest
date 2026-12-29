// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

const fitView = vi.fn();
const setCenter = vi.fn();
const setViewport = vi.fn();
const nodes = [
  { id: 'a', position: { x: 0, y: 0 } },
  { id: 'b', position: { x: 300, y: 200 } },
];
vi.mock('@xyflow/react', () => ({
  useNodesInitialized: () => true,
  useReactFlow: () => ({
    fitView,
    setCenter,
    setViewport,
    getNodes: () => nodes,
    getEdges: () => [],
    getNodesBounds: () => ({ x: 0, y: 0, width: 400, height: 260 }),
  }),
  useReactFlowStoreApi: () => ({
    optionsStore: {
      getState: () => ({
        domNode: {
          getBoundingClientRect: () => ({ width: 1200, height: 700 }),
        },
      }),
    },
  }),
}));

import { useViewerFit } from './useViewerFit';

describe('useViewerFit', () => {
  it('при открытии подгоняет карту с полями в процентах: в xyflow 13 число в padding — пиксели', () => {
    const { result } = renderHook(() => useViewerFit());
    expect(fitView).toHaveBeenCalledWith({ padding: '12%' });
    expect(setCenter).not.toHaveBeenCalled();
    act(() => result.current.showAll()); // «Показать всё» — те же поля
    expect(fitView).toHaveBeenCalledTimes(2);
    expect(fitView).toHaveBeenLastCalledWith({ padding: '12%' });
  });

  it('phone: влезающая карта — целиком, без прыжка к фигуре', () => {
    fitView.mockClear();
    renderHook(() => useViewerFit(true));
    expect(fitView).toHaveBeenCalledTimes(1);
    expect(setViewport).not.toHaveBeenCalled();
  });
});
