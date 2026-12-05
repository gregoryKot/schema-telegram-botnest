// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render } from '@testing-library/react';

const setViewport = vi.fn();
let nodesReady = true;
let domWidth = 800;
vi.mock('@xyflow/react', () => ({
  useReactFlow: () => ({ setViewport }),
  useNodesInitialized: () => nodesReady,
  useReactFlowStoreApi: () => ({ optionsStore: { getState: () => ({ domNode: { getBoundingClientRect: () => ({ width: domWidth }) } }) } }),
}));

import { useInitialViewport } from './useInitialViewport';

function Probe(p: { kind: string; count: number; fit: (ms: number) => void }) {
  useInitialViewport('vp-key', p.kind, p.count, p.fit);
  return null;
}

describe('useInitialViewport', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    setViewport.mockClear();
    nodesReady = true;
    domWidth = 800;
    localStorage.clear();
  });
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

  it('сохранённый вид восстанавливается', () => {
    localStorage.setItem('vp-key', JSON.stringify({ x: 5, y: 6, zoom: 2 }));
    const fit = vi.fn();
    render(<Probe kind="free" count={3} fit={fit} />);
    vi.runAllTimers();
    expect(setViewport).toHaveBeenCalledWith({ x: 5, y: 6, zoom: 2 });
    expect(fit).not.toHaveBeenCalled();
  });

  it('пустая карта пары — середина холста посередине экрана', () => {
    render(<Probe kind="couple" count={0} fit={vi.fn()} />);
    expect(setViewport).toHaveBeenCalledWith({ x: 400, y: 0, zoom: 1 });
  });

  it('пустая карта пары ждёт ненулевой ширины через requestAnimationFrame', () => {
    domWidth = 0;
    const raf = vi.fn((cb: FrameRequestCallback) => { setTimeout(() => cb(0), 0); return 1; });
    vi.stubGlobal('requestAnimationFrame', raf);
    render(<Probe kind="couple" count={0} fit={vi.fn()} />);
    expect(setViewport).not.toHaveBeenCalled();
    domWidth = 600;
    vi.runAllTimers();
    expect(raf).toHaveBeenCalled();
    expect(setViewport).toHaveBeenCalledWith({ x: 300, y: 0, zoom: 1 });
  });

  it('пустая карта другого вида не двигает вид', () => {
    const fit = vi.fn();
    render(<Probe kind="free" count={0} fit={fit} />);
    vi.runAllTimers();
    expect(setViewport).not.toHaveBeenCalled();
    expect(fit).not.toHaveBeenCalled();
  });

  it('непустая карта — fit(0), когда узлы замерены', () => {
    const fit = vi.fn();
    nodesReady = false;
    const { rerender } = render(<Probe kind="free" count={2} fit={fit} />);
    expect(fit).not.toHaveBeenCalled();
    nodesReady = true;
    rerender(<Probe kind="free" count={2} fit={fit} />);
    expect(fit).toHaveBeenCalledWith(0);
  });

  it('таймер восстановления снимается при размонтировании', () => {
    localStorage.setItem('vp-key', JSON.stringify({ x: 1, y: 1, zoom: 1 }));
    const { unmount } = render(<Probe kind="free" count={1} fit={vi.fn()} />);
    unmount();
    vi.runAllTimers();
    expect(setViewport).not.toHaveBeenCalled();
  });
});
