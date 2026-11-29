import { describe, it, expect } from 'vitest';
import { captionPlace, holeBox } from './tourGeometry';

describe('holeBox', () => {
  it('поле вокруг элемента и обрезка по краям экрана', () => {
    expect(holeBox({ top: 100, left: 20, width: 100, height: 50 }, 390, 844)).toEqual({ top: 94, left: 14, width: 112, height: 62 });
    expect(holeBox({ top: 800, left: 0, width: 390, height: 60 }, 390, 844)).toEqual({ top: 794, left: 0, width: 390, height: 50 });
  });
});

describe('captionPlace', () => {
  it('влезает под вырезом — ставится под ним; ширина телефона минус поля', () => {
    const p = captionPlace({ top: 100, left: 10, width: 370, height: 200 }, 390, 844, 160);
    expect(p).toEqual({ top: 312, left: 16, width: 358, side: 'below' });
  });

  it('снизу места нет — над вырезом (нижнее меню)', () => {
    const p = captionPlace({ top: 780, left: 120, width: 80, height: 60 }, 390, 844, 160);
    expect(p.side).toBe('above');
    expect(p.top).toBe(780 - 12 - 160);
  });

  it('высокий элемент на маленьком экране — поверх его низа, не за краем', () => {
    const p = captionPlace({ top: 40, left: 0, width: 360, height: 560 }, 360, 640, 180);
    expect(p.side).toBe('over');
    expect(p.top).toBe(640 - 16 - 180);
  });

  it('на компьютере ширина ограничена и центр — по вырезу, не за правым краем', () => {
    const p = captionPlace({ top: 100, left: 1200, width: 200, height: 100 }, 1440, 900, 160);
    expect(p.width).toBe(360);
    expect(p.left).toBe(1440 - 16 - 360);
  });
});
