// @vitest-environment jsdom
// Telegram SDK грузится асинхронно: объект появляется ПОСЛЕ первого рендера, и отступ шапки обязан перечитаться.
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { render, screen, act, cleanup } from '@testing-library/react';
import { setHost } from './index';
import { useSafeTop } from './safezone';

function Probe() {
  return <div data-testid="top">{useSafeTop()}</div>;
}

function top(): number {
  return Number(screen.getByTestId('top').textContent);
}

/** Скрипт мессенджера доехал: WebApp появился и назвал платформу. */
function telegramArrives(): void {
  (globalThis as unknown as { Telegram: unknown }).Telegram = {
    WebApp: {
      platform: 'ios',
      initData: 'query_id=1',
      onEvent: () => {},
      offEvent: () => {},
    },
  };
}

beforeEach(() => {
  vi.useFakeTimers();
  setHost(null);
  delete (globalThis as unknown as { Telegram?: unknown }).Telegram;
  Object.defineProperty(navigator, 'userAgent', {
    value: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)',
    configurable: true,
  });
});

afterEach(() => {
  vi.useRealTimers();
  setHost(null);
  delete (globalThis as unknown as { Telegram?: unknown }).Telegram;
  cleanup();
});

describe('useSafeTop — хост определился позже монтирования', () => {
  it('браузер на старте, Telegram через мгновение → отступ пересчитан', () => {
    render(<Probe />);
    expect(top()).toBe(0);

    telegramArrives();
    act(() => {
      vi.advanceTimersByTime(600);
    });

    // Ниже нижнего края пилюли «Закрыть» (~87pt), а не просто «не ноль».
    expect(top()).toBeGreaterThan(87);
  });

  it('в браузере лишнего отступа не появляется даже после всех перечитываний', () => {
    render(<Probe />);
    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(top()).toBe(0);
  });

  it('возврат в приложение перечитывает инсеты', () => {
    render(<Probe />);
    expect(top()).toBe(0);

    telegramArrives();
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });

    expect(top()).toBeGreaterThan(87);
  });
});
