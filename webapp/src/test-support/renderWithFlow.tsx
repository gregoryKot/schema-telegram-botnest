// Общий тестовый хелпер для компонентов на @xyflow/react (CLAUDE.md: «одна
// механика — один компонент» действует и для тестовой инфраструктуры — не
// копируем ReactFlowProvider/полифиллы в каждый *.test.tsx карты режимов).
//
// jsdom не реализует ResizeObserver и window.matchMedia, которые @xyflow/react
// и ModeMapCanvas дергают при монтировании — без полифиллов рендер падает
// ДО того, как тест успеет что-то проверить (см. ModeMapCanvas.tsx: isDesktop
// использует matchMedia напрямую в теле компонента, не в эффекте).
import { vi } from 'vitest';
import { PHONE_MEDIA } from '../utils/phoneLayout';
import { render, fireEvent, type RenderResult } from '@testing-library/react';
import { ReactFlowProvider } from '@xyflow/react';
import type { ReactElement } from 'react';

/** Ставит ResizeObserver/matchMedia полифиллы — вызывать в beforeEach. */
export function installFlowTestPolyfills() {
  class ResizeObserverStub {
    observe() { /* xyflow не использует размеры в jsdom-тестах */ }
    unobserve() { /* noop */ }
    disconnect() { /* noop */ }
  }
  globalThis.ResizeObserver = ResizeObserverStub;
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    // Условие телефона (utils/phoneLayout) в jsdom — по innerWidth, как до перехода на matchMedia.
    matches: query === PHONE_MEDIA ? window.innerWidth < 768 : false, media: query,
    addEventListener: vi.fn(), removeEventListener: vi.fn(),
  })) as unknown as typeof window.matchMedia;
}

/** Рендерит компонент внутри ReactFlowProvider — нужен для useViewport()/useReactFlow(). */
export function renderWithFlow(ui: ReactElement): RenderResult {
  return render(<ReactFlowProvider>{ui}</ReactFlowProvider>);
}

// Кнопка тулбара карты режимов (TbBtn) по имени: подсказка появляется с задержкой, имя — в aria-label.
export function clickToolbarButton(container: HTMLElement, label: string): void {
  const btn = Array.from(container.querySelectorAll('button')).find((b) => b.getAttribute('aria-label') === label);
  if (!btn || btn.disabled) throw new Error(`toolbar-кнопка не найдена или отключена: "${label}"`);
  fireEvent.click(btn);
}
