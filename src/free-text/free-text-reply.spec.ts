import { PointerWindow, POINTER_WINDOW_MS } from './free-text-reply';

describe('PointerWindow', () => {
  it('в пределах окна второй раз не показывает, после — показывает', () => {
    const w = new PointerWindow<string>();
    expect(w.claim('a', 0)).toBe(true);
    expect(w.claim('a', POINTER_WINDOW_MS - 1)).toBe(false);
    expect(w.claim('b', 1)).toBe(true);
    expect(w.claim('a', POINTER_WINDOW_MS)).toBe(true);
  });

  it('уборка забывает закончившиеся окна и оставляет живые', () => {
    const w = new PointerWindow<string>();
    w.claim('old', 0);
    w.claim('live', POINTER_WINDOW_MS - 1);
    w.sweep(POINTER_WINDOW_MS);
    expect(w.size).toBe(1);
    expect(w.claim('live', POINTER_WINDOW_MS)).toBe(false);
  });
});
