// Сверка hex группы режимов (canvas, SVG листа «Схема — это что?») с таблицей тонов MODE_GROUP_HUE (правило №4).
import { describe, it, expect } from 'vitest';
import { MODE_GROUP_COLOR } from './modeGroupColor';
import { MODE_GROUP_HUE, oklchHex } from './entityHue';

/** Цвет MODE_GROUP_COLOR → группа MODE_GROUP_HUE с его тоном; у копингов тоны разные, общий — избегания. */
const HUE_GROUP: Record<keyof typeof MODE_GROUP_COLOR, string> = {
  child: 'child',
  coping: 'coping_avoidance',
  critic: 'critic',
  healthy: 'healthy',
};

describe('MODE_GROUP_COLOR ↔ MODE_GROUP_HUE', () => {
  it.each(Object.entries(HUE_GROUP))(
    '%s: hex — тон .tone-fill с hue своей группы',
    (group, hueGroup) => {
      const { hex } = MODE_GROUP_COLOR[group as keyof typeof MODE_GROUP_COLOR];
      expect(hex).toMatch(/^#[0-9a-f]{6}$/);
      expect(oklchHex(0.58, 0.12, MODE_GROUP_HUE[hueGroup])).toBe(hex);
    },
  );

  it('вне общего цвета остаются только два других копинга', () => {
    const covered = new Set(Object.values(HUE_GROUP));
    expect(Object.keys(MODE_GROUP_HUE).filter((g) => !covered.has(g))).toEqual([
      'coping_surrender',
      'coping_overcompensation',
    ]);
    expect(Object.keys(HUE_GROUP).sort()).toEqual(
      Object.keys(MODE_GROUP_COLOR).sort(),
    );
  });
});
