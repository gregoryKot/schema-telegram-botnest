// @vitest-environment jsdom
// Память формы: что было на экране, тем же силуэтом и загружается; сбой и недогруженный экран не запоминаются.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { forgetShapes, menuClients, rememberMenu, rememberShape, shapeOf } from './shapeMemory';

let stop: (() => void) | undefined;
const go = (path: string) => window.history.replaceState(null, '', path);

function show(path: string, html: string) {
  stop?.();
  go(path);
  document.body.innerHTML = `<div id="root">${html}</div>`;
  stop = rememberShape(document.getElementById('root'));
  vi.advanceTimersByTime(400);
}
const tiles = (n: number) => '<img>'.repeat(n);
const count = () => shapeOf('page')?.b.length;

describe('shapeMemory', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(80);
    vi.spyOn(Element.prototype, 'scrollHeight', 'get').mockReturnValue(80);
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ x: 0, y: 0, left: 0, top: 0, right: 100, bottom: 80, width: 100, height: 80 } as DOMRect);
  });
  afterEach(() => { stop?.(); stop = undefined; vi.restoreAllMocks(); vi.unstubAllGlobals(); vi.useRealTimers(); });

  it('первый вход — формы нет, второй — прошлая; у каждого адреса своя, слэш в конце её не меняет', () => {
    go('/cabinet');
    expect(shapeOf('page')).toBeUndefined();
    show('/cabinet', tiles(3));
    show('/cabinet/aaaaaaah/tasks', tiles(1));
    expect(count()).toBe(1);
    go('/cabinet/');
    expect(count()).toBe(3);
  });

  it('другая ширина окна — как первый вход', () => {
    show('/cabinet', tiles(2));
    vi.stubGlobal('innerWidth', window.innerWidth + 100);
    expect(shapeOf('page')).toBeUndefined();
  });

  it.each([['грузится', '<div class="skel"></div>'], ['сбой', '<div role="alert"></div>']])('%s — прежняя форма остаётся', (_name, extra) => {
    show('/cabinet', tiles(3));
    show('/cabinet', tiles(1) + extra);
    expect(count()).toBe(3);
  });

  it('содержимое сменилось — форма обновляется; раскрытое по тапу в неё не попадает', async () => {
    show('/cabinet', `${tiles(3)}<button aria-expanded="false"></button>`);
    document.querySelector('img')?.remove();
    await vi.waitFor(() => { vi.advanceTimersByTime(400); expect(count()).toBe(3); });
    document.querySelector('button')!.setAttribute('aria-expanded', 'true');
    document.getElementById('root')!.insertAdjacentHTML('beforeend', tiles(4));
    await Promise.resolve();
    vi.advanceTimersByTime(1000);
    expect(count()).toBe(3);
  });

  it('содержимое закрытого раздела в форму не попадает, его строка-заголовок — попадает', () => {
    show('/cabinet', `<details><summary>${tiles(1)}</summary>${tiles(4)}</details>`);
    expect(count()).toBe(1);
    show('/cabinet/today', `<details open><summary>${tiles(1)}</summary>${tiles(4)}</details>`);
    expect(count()).toBe(5);
  });

  it('клиента удалили — его адресов в памяти нет, чужие остались', () => {
    for (const path of ['/cabinet/aaaaaaah', '/cabinet/aaaaaaah/plan', '/cabinet/bbbbbbbk']) show(path, tiles(1));
    forgetShapes('aaaaaaah');
    expect(Object.keys(JSON.parse(localStorage.getItem('cabinet_shapes')!) as object)).toEqual(['/cabinet/bbbbbbbk']);
  });

  it('число клиентов в меню: ни разу не открывали — 0', () => {
    expect(menuClients()).toBe(0);
    rememberMenu(8);
    expect(menuClients()).toBe(8);
  });

  it('помнит 60 адресов, старые вытесняются; испорченная запись не роняет экран', () => {
    for (let i = 0; i < 61; i++) show(`/cabinet/c${i}`, tiles(1));
    expect(Object.keys(JSON.parse(localStorage.getItem('cabinet_shapes')!) as object)).toHaveLength(60);
    go('/cabinet/c0');
    expect(shapeOf('page')).toBeUndefined();
    localStorage.setItem('cabinet_shapes', '{');
    expect(shapeOf('page')).toBeUndefined();
  });
});
