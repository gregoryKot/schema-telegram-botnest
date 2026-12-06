import { describe, it, expect, vi } from 'vitest';
import { allSettingRows } from './settingsRows';
import type { PaletteInput } from './paletteInput';

vi.mock('../settingsSheet/homeIconMode', () => ({ homeIconMode: () => 'browser' }));

const keys = (therapist: boolean) =>
  allSettingRows({ therapist, run: { setting: vi.fn(), path: vi.fn(), logout: vi.fn() } } as unknown as PaletteInput).map((r) => r.key);

describe('строки поиска «Настройки» из реестра листов', () => {
  it('«Профиль» — частями (имя, обращение, режим), без своей строки', () => {
    expect(keys(true)).toEqual(expect.arrayContaining(['setting:s-name', 'setting:s-address', 'setting:s-mode']));
    expect(keys(true)).not.toContain('setting:s-profile');
  });
  it('«Оформление» — своей строкой, «Значок на экране» — отдельной следом', () => {
    const k = keys(false);
    expect(k.indexOf('setting:s-home')).toBe(k.indexOf('setting:s-appearance') + 1);
  });
});
