// @vitest-environment jsdom
// Память формы: что было на экране, тем же силуэтом и загружается; сбой и недогруженный экран не запоминаются.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { rememberShape, shapeRows, wasEmpty } from './shapeMemory';

const HEIGHT = 80;
let stop: (() => void) | undefined;

function show(path: string, html: string) {
  stop?.();
  window.history.replaceState(null, '', path);
  document.body.innerHTML = `<div id="root">${html}</div>`;
  stop = rememberShape(document.getElementById('root'));
  vi.advanceTimersByTime(400);
}
const clients = (n: number) => `<div class="tc-page">${'<button class="tc-tile"></button>'.repeat(n)}</div>`;

describe('shapeMemory', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(HEIGHT);
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ height: HEIGHT } as DOMRect);
  });
  afterEach(() => { stop?.(); stop = undefined; vi.restoreAllMocks(); vi.useRealTimers(); });

  it('первый вход — обычное число строк, второй — прошлое число и высоты', () => {
    window.history.replaceState(null, '', '/cabinet');
    expect(shapeRows('client', 6)).toHaveLength(6);
    show('/cabinet', clients(3));
    expect(shapeRows('client', 6)).toEqual([HEIGHT, HEIGHT, HEIGHT]);
    expect(shapeRows('claim', 1)).toEqual([]); // плашки в прошлый раз не было
    expect(wasEmpty()).toBe(false);
  });

  it('у каждого адреса своя форма, слэш в конце её не меняет', () => {
    show('/cabinet', clients(3));
    show('/cabinet/aaaaaaah/tasks', '<section class="tk-empty"><h2>Заданий пока нет</h2></section>');
    expect(wasEmpty()).toBe(true);
    window.history.replaceState(null, '', '/cabinet/');
    expect(wasEmpty()).toBe(false);
    expect(shapeRows('client', 6)).toHaveLength(3);
  });

  it('другая ширина окна — остаётся только число', () => {
    show('/cabinet', clients(2));
    vi.stubGlobal('innerWidth', window.innerWidth + 100);
    expect(shapeRows('client', 6)).toEqual([undefined, undefined]);
    vi.unstubAllGlobals();
  });

  it.each([
    ['грузится', '<div class="skel"></div>'],
    ['сбой', '<div role="alert"></div>'],
  ])('%s — прежняя форма остаётся', (_name, extra) => {
    show('/cabinet', clients(3));
    show('/cabinet', clients(1) + extra);
    expect(shapeRows('client', 6)).toHaveLength(3);
  });

  it('содержимое сменилось — форма обновляется', async () => {
    show('/cabinet', clients(3));
    document.querySelector('.tc-tile')?.remove();
    await vi.waitFor(() => {
      vi.advanceTimersByTime(400);
      expect(shapeRows('client', 6)).toHaveLength(2);
    });
  });

  it('помнит 60 адресов, старые вытесняются; испорченная запись не роняет экран', () => {
    for (let i = 0; i < 61; i++) show(`/cabinet/c${i}`, clients(1));
    expect(Object.keys(JSON.parse(localStorage.getItem('cabinet_shapes') ?? '{}') as object)).toHaveLength(60);
    window.history.replaceState(null, '', '/cabinet/c0');
    expect(shapeRows('client', 6)).toHaveLength(6);
    localStorage.setItem('cabinet_shapes', '{');
    expect(shapeRows('client', 6)).toHaveLength(6);
  });
});
