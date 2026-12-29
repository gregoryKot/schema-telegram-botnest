// @vitest-environment jsdom
// Устаревший чанк после деплоя: текст ошибки трёх движков и защита от цикла
// перезагрузок (инцидент 2026-10-19, Safari).
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { isChunkLoadError, reloadForFreshChunks } from './chunkReload';

describe('isChunkLoadError', () => {
  it.each([
    'Failed to fetch dynamically imported module: https://x/assets/a.js', // Chrome
    'Importing a module script failed.', // Safari
    'error loading dynamically imported module', // Firefox
    'Loading chunk 3 failed',
    'Unable to preload CSS for /assets/a.css', // Vite preload
  ])('«%s» — устаревший чанк', (m) => {
    expect(isChunkLoadError(m)).toBe(true);
  });

  it.each([
    'e is not iterable',
    'Cannot read properties of undefined',
    '',
    undefined,
    null,
  ])('«%s» — обычная ошибка, не чанк', (m) => {
    expect(isChunkLoadError(m)).toBe(false);
  });
});

describe('reloadForFreshChunks', () => {
  const reload = vi.fn();
  beforeEach(() => {
    reload.mockReset();
    sessionStorage.clear();
    Object.defineProperty(window, 'location', {
      value: { ...window.location, reload },
      writable: true,
    });
  });

  it('первый раз перезагружает и ставит метку', () => {
    expect(reloadForFreshChunks(1_000_000)).toBe(true);
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('повтор в течение минуты — без перезагрузки (нет цикла)', () => {
    reloadForFreshChunks(1_000_000);
    expect(reloadForFreshChunks(1_030_000)).toBe(false);
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('следующий деплой позже минуты — снова перезагружает', () => {
    reloadForFreshChunks(1_000_000);
    expect(reloadForFreshChunks(1_100_000)).toBe(true);
    expect(reload).toHaveBeenCalledTimes(2);
  });
});

describe('installChunkReloadListener', () => {
  it('vite:preloadError перезагружает страницу и гасит событие', async () => {
    const { installChunkReloadListener } = await import('./chunkReload');
    const reload = vi.fn();
    Object.defineProperty(window, 'location', {
      value: { ...window.location, reload },
      writable: true,
    });
    sessionStorage.clear();
    installChunkReloadListener();
    const event = new Event('vite:preloadError', { cancelable: true });
    window.dispatchEvent(event);
    expect(reload).toHaveBeenCalledTimes(1);
    expect(event.defaultPrevented).toBe(true);
  });
});

describe('importByPress', () => {
  it('сбой модуля по нажатию не перезагружает страницу: ошибка доходит до кнопки', async () => {
    vi.resetModules();
    const m = await import('./chunkReload');
    const reload = vi.fn();
    Object.defineProperty(window, 'location', { value: { ...window.location, reload }, writable: true });
    sessionStorage.clear();
    const target = new EventTarget() as Window;
    m.installChunkReloadListener(target);
    const fail = () => target.dispatchEvent(new Event('vite:preloadError', { cancelable: true }));
    await expect(m.importByPress(async () => { fail(); throw new Error('404'); })).rejects.toThrow('404');
    expect(reload).not.toHaveBeenCalled();
    fail(); // раздел, а не кнопка, — перезагрузка как раньше
    expect(reload).toHaveBeenCalledTimes(1);
  });
});

describe('isStaleChunkError', () => {
  it('после начатой перезагрузки ошибка React от пустого import() — тоже чанк', async () => {
    vi.resetModules();
    const m = await import('./chunkReload');
    const message = "undefined is not an object (evaluating 'e._result.default')";
    expect(m.isStaleChunkError(message)).toBe(false);
    Object.defineProperty(window, 'location', {
      value: { ...window.location, reload: vi.fn() },
      writable: true,
    });
    sessionStorage.clear();
    expect(m.reloadForFreshChunks()).toBe(true);
    expect(m.isStaleChunkError(message)).toBe(true);
  });
});
