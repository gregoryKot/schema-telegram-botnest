import { describe, it, expect } from 'vitest';
import {
  PRIVACY_TILE_LOOK,
} from './cabinetLook';

describe('cabinetLook', () => {
  it('дисклеймер 2×2: у каждой гарантии свой знак, оттенков нет', () => {
    const sign = Object.fromEntries(PRIVACY_TILE_LOOK.map((t) => [t.key, t.sign]));
    expect(sign).toEqual({ encrypt: 'limits', access: 'talk', login: 'brand', delete: 'check' });
    expect(PRIVACY_TILE_LOOK.some((t) => 'hue' in t)).toBe(false);
  });
});
