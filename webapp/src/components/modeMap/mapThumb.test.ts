import { describe, expect, it } from 'vitest';
import type { ModeMapNode } from '../../api';
import { mapCardMeta, mapThumb, THUMB } from './mapThumb';
import { TYPE_HUE } from './nodePaper';

const node = (id: string, type: ModeMapNode['type'], x: number, y: number): ModeMapNode =>
  ({ id, type, position: { x, y }, data: { label: id } });

describe('mapThumb — миниатюра карты', () => {
  it('пустая карта — без плашек', () => {
    expect(mapThumb([])).toEqual([]);
  });

  it('крайние фигуры ложатся по краям рамки, средняя — между ними; оттенок — бумаги фигуры', () => {
    const [a, b, c] = mapThumb([node('a', 'trigger', 100, 0), node('b', 'child', 300, 200), node('c', 'critic', 500, 400)]);
    expect([a.left, a.top]).toEqual([THUMB.pad, THUMB.pad]);
    expect([c.left, c.top]).toEqual([THUMB.w - THUMB.pad - THUMB.bw, THUMB.h - THUMB.pad - THUMB.bh]);
    expect(b.left).toBeGreaterThan(a.left);
    expect(b.left).toBeLessThan(c.left);
    expect([a.hue, b.hue, c.hue]).toEqual([TYPE_HUE.trigger, TYPE_HUE.child, TYPE_HUE.critic]);
  });

  it('одна фигура — по центру; круг потребностей не рисуется; больше max — обрезается', () => {
    const [only] = mapThumb([node('a', 'child', 40, 40), node('w', 'needs', 0, 0)]);
    expect(only.left).toBe(Math.round(THUMB.pad + (THUMB.w - 2 * THUMB.pad - THUMB.bw) / 2));
    const many = Array.from({ length: THUMB.max + 5 }, (_, i) => node(`n${i}`, 'coping', i * 10, 0));
    expect(mapThumb(many)).toHaveLength(THUMB.max);
  });
});

describe('mapCardMeta — подпись карты', () => {
  it('день правки и число фигур с согласованием', () => {
    expect(mapCardMeta('2020-11-27T10:00:00.000Z', 6)).toMatch(/^сохранено 27 ноя.* · 6 фигур$/);
    expect(mapCardMeta('2020-11-20T10:00:00.000Z', 1)).toMatch(/· 1 фигура$/);
    expect(mapCardMeta(new Date().toISOString(), 4)).toBe('сохранено сегодня · 4 фигуры');
  });

  it('нечитаемая дата — только число фигур', () => {
    expect(mapCardMeta('нет', 0)).toBe('0 фигур');
  });
});
