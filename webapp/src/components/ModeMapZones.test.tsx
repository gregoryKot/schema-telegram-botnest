// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import { render } from '@testing-library/react';

let vp = { x: 0, y: 0, zoom: 1 };
vi.mock('@xyflow/react', () => ({ useViewport: () => vp }));

import { ModeMapZones } from './ModeMapZones';

const labelTop = (text: string) => {
  const el = Array.from(document.querySelectorAll('span')).find((s) => s.textContent?.startsWith(text)) as HTMLElement;
  return { top: parseFloat(el.style.top), left: el.style.left };
};

describe('ModeMapZones: подписи зон', () => {
  it('стоят у левого края экрана, не в координатах холста', () => {
    vp = { x: -500, y: 0, zoom: 1 };
    render(<ModeMapZones />);
    expect(labelTop('Копинги').left).toBe('12px');
  });

  it('при панораме вниз подпись зоны не уходит выше видимой области', () => {
    vp = { x: 0, y: -300, zoom: 1 };
    render(<ModeMapZones />);
    expect(labelTop('Копинги').top).toBe(8); // верх зоны на y=-240, зажато до 8
  });

  it('при зуме подпись остаётся внутри своей зоны', () => {
    vp = { x: 0, y: -2000, zoom: 0.5 };
    const { unmount } = render(<ModeMapZones />);
    const t = labelTop('Копинги').top;
    unmount();
    // низ зоны (y1=400) на экране: -2000 + 200 = -1800; подпись зажата не ниже низа зоны минус 24
    expect(t).toBe(-1800 - 24);
  });

  it('без панорамы подпись — у верха своей зоны', () => {
    vp = { x: 0, y: 100, zoom: 1 };
    render(<ModeMapZones />);
    expect(labelTop('Копинги').top).toBe(100 + 60 + 8);
  });
});
