// @vitest-environment jsdom
// Canvas-конфетти (нейроинклюзивность): при сниженной анимации не запускается
// вовсе — это ветвление было единственным тестируемым без канваса. Здесь
// добавлен полный прогон анимации через подменённый 2d-контекст (jsdom его не
// реализует, поэтому canvas.getContext замокан на прототипе — как в
// share/cards/canvas.test-helpers.ts) и подменённый requestAnimationFrame:
// синхронный мок прогоняет кадры до конца без реальных таймеров.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, cleanup } from '@testing-library/react';
import { renderHook } from '@testing-library/react';
import { useConfetti } from './useConfetti';
import * as reducedMotion from '../utils/reducedMotion';

function fakeCtx() {
  return {
    clearRect: vi.fn(),
    save: vi.fn(),
    restore: vi.fn(),
    translate: vi.fn(),
    rotate: vi.fn(),
    fillRect: vi.fn(),
    fillStyle: '',
    globalAlpha: 1,
  };
}

function TestCanvas() {
  const canvasRef = useConfetti();
  return <canvas ref={canvasRef} data-testid="confetti-canvas" />;
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('useConfetti', () => {
  it('цвета кусочков — из токенов палитры вида', () => {
    vi.spyOn(reducedMotion, 'isReducedMotion').mockReturnValue(false);
    vi.spyOn(window, 'getComputedStyle').mockReturnValue(
      { getPropertyValue: (name: string) => ` c(${name})` } as unknown as CSSStyleDeclaration,
    );
    const ctx = fakeCtx();
    const seen = new Set<string>();
    ctx.fillRect.mockImplementation(() => seen.add(ctx.fillStyle));
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(ctx as never);
    let frames = 0;
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => { if (frames++ < 2) cb(0); return frames; });
    vi.stubGlobal('cancelAnimationFrame', () => {});

    render(<TestCanvas />);

    expect([...seen].every((c) => ['c(--accent)', 'c(--art-coral)', 'c(--accent-hot)'].includes(c))).toBe(true);
    expect(seen.size).toBeGreaterThan(1);
  });

  it('возвращает ref для canvas', () => {
    vi.spyOn(reducedMotion, 'isReducedMotion').mockReturnValue(true);
    const { result } = renderHook(() => useConfetti());
    expect(result.current).toHaveProperty('current');
  });

  it('при isReducedMotion=true анимация не запускается вовсе', () => {
    vi.spyOn(reducedMotion, 'isReducedMotion').mockReturnValue(true);
    const getContext = vi.spyOn(HTMLCanvasElement.prototype, 'getContext');
    const raf = vi.fn();
    vi.stubGlobal('requestAnimationFrame', raf);
    render(<TestCanvas />);
    expect(getContext).not.toHaveBeenCalled();
    expect(raf).not.toHaveBeenCalled();
  });

  it('при isReducedMotion=false и canvasRef=null (компонент не смонтирован) эффект не падает', () => {
    vi.spyOn(reducedMotion, 'isReducedMotion').mockReturnValue(false);
    expect(() => renderHook(() => useConfetti())).not.toThrow();
  });

  it('полный прогон: канвас размечен под окно, кадры очищаются и рисуются, по завершении канвас стёрт и кадры больше не просятся', () => {
    vi.spyOn(reducedMotion, 'isReducedMotion').mockReturnValue(false);
    const ctx = fakeCtx();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
      ctx as unknown as CanvasRenderingContext2D,
    );
    // Синхронный raf: каждый кадр гонится сразу же, без реальных таймеров —
    // анимация из ~80 частиц с угасанием после 60-го кадра завершается
    // за конечное число рекурсивных вызовов.
    let frames = 0;
    vi.stubGlobal(
      'requestAnimationFrame',
      vi.fn((cb: FrameRequestCallback) => {
        frames++;
        cb(0);
        return frames;
      }),
    );
    vi.stubGlobal('cancelAnimationFrame', vi.fn());

    const { rerender } = render(<TestCanvas />);
    const rafCalls = frames;

    // Анимация завершилась сама (иначе синхронный raf ушёл бы в бесконечность)
    // и последним действием стёрла канвас — на экране не остаётся застывших
    // частиц.
    expect(rafCalls).toBeGreaterThan(60);
    const last = ctx.clearRect.mock.calls.at(-1)!;
    expect(last.slice(0, 2)).toEqual([0, 0]);
    // Ре-рендер родителя (новый колбэк, новые пропсы) не перезапускает
    // конфетти: эффект завязан только на монтирование.
    rerender(<TestCanvas />);
    expect(frames).toBe(rafCalls);
    expect(ctx.clearRect).toHaveBeenCalled();
    // Первый вызов каждого кадра стирает канвас целиком — от нуля до его
    // собственных width/height (не жёстко захардкоженных чисел).
    const [firstCall] = ctx.clearRect.mock.calls;
    expect(firstCall[0]).toBe(0);
    expect(firstCall[1]).toBe(0);
    expect(firstCall[2]).toBeGreaterThan(0);
    expect(firstCall[3]).toBeGreaterThan(0);
    expect(ctx.fillRect).toHaveBeenCalled();
    // Частицы красятся в один из объявленных hex-цветов конфетти, не в
    // CSS-переменную (canvas fillStyle их не понимает — см. комментарий в источнике).
    expect(ctx.fillStyle).toMatch(/^#[0-9a-f]{6}$/i);
  });

  it('размонтирование до завершения анимации отменяет именно тот requestAnimationFrame, что был запущен', () => {
    vi.spyOn(reducedMotion, 'isReducedMotion').mockReturnValue(false);
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
      fakeCtx() as unknown as CanvasRenderingContext2D,
    );
    // На этот раз raf ничего не выполняет — просто выдаёт id, как в браузере
    // между кадрами: анимация «подвисает» на первом кадре, что и проверяем.
    const raf = vi.fn(() => 42);
    const caf = vi.fn();
    vi.stubGlobal('requestAnimationFrame', raf);
    vi.stubGlobal('cancelAnimationFrame', caf);

    const { unmount } = render(<TestCanvas />);
    expect(raf).toHaveBeenCalledTimes(1);

    unmount();

    expect(caf).toHaveBeenCalledWith(42);
  });
});
