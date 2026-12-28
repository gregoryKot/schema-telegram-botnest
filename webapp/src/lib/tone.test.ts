import { describe, it, expect } from 'vitest';
import { SCHEMA_DOMAINS, MODE_GROUPS } from '../../../shared/src/schemaTherapy/schemaTherapyData';
import { NEED_ORDER } from '../../../shared/src/needs/types';
import { DOMAIN_HUE, MODE_GROUP_HUE, NEED_HUE, hueStyle } from './tone';

describe('tone: реестры оттенков сверены с данными', () => {
  it('у каждого домена схем есть оттенок, и все пять разные', () => {
    const ids = SCHEMA_DOMAINS.map((d) => d.id);
    expect(Object.keys(DOMAIN_HUE).sort()).toEqual([...ids].sort());
    expect(new Set(ids.map((id) => DOMAIN_HUE[id])).size).toBe(ids.length);
  });
  it('у каждой группы режимов есть оттенок', () => {
    expect(Object.keys(MODE_GROUP_HUE).sort()).toEqual(MODE_GROUPS.map((g) => g.id).sort());
  });
  it('у каждой потребности есть оттенок', () => {
    expect(Object.keys(NEED_HUE).sort()).toEqual([...NEED_ORDER].sort());
  });
});

describe('tone: hueStyle', () => {
  it('кладёт только --h, без hue — нейтральный оттенок', () => {
    expect(hueStyle(40)).toEqual({ '--h': 40 });
    expect(hueStyle(266)).toEqual({ '--h': 266 });
    expect(hueStyle(undefined)).toEqual({ '--h': 90 });
  });
});
