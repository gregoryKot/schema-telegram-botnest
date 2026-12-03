import { describe, it, expect } from 'vitest';
import { foldResized, nodeSize, sizeStyle, SIZE_MAX, SIZE_MIN } from './nodeSize';
import { fromFlowNodes, toFlowNodes, type FlowNode } from '../modeMapFlow';

const node = (extra: Partial<FlowNode> = {}): FlowNode => ({ id: 'a', type: 'healthy', position: { x: 5, y: 6 }, data: { label: 'А' }, ...extra });

describe('nodeSize', () => {
  it('без размера и с битым размером — фигура облегает текст', () => {
    expect(nodeSize(undefined)).toBeNull();
    expect(nodeSize({ size: { w: NaN, h: 40 } })).toBeNull();
    expect(sizeStyle({})).toEqual({});
  });
  it('размер зажат в разумные границы', () => {
    expect(nodeSize({ size: { w: 5, h: 99999 } })).toEqual({ w: SIZE_MIN.w, h: SIZE_MAX });
    expect(sizeStyle({ size: { w: 240.6, h: 90 } })).toEqual({ width: 241, minHeight: 90 });
  });
});

describe('foldResized', () => {
  it('width/height ручки переезжают в data.size, узел снова меряется по листу', () => {
    const [n] = foldResized([node({ width: 300, height: 120 })], ['a']);
    expect(n.width).toBeUndefined();
    expect(n.height).toBeUndefined();
    expect(n.data.size).toEqual({ w: 300, h: 120 });
    expect(n.data.label).toBe('А');
  });
  it('чужие узлы и узлы без ширины не трогает', () => {
    const other = node({ id: 'b', width: 300, height: 120 });
    const plain = node();
    const out = foldResized([other, plain], ['a']);
    expect(out[0]).toBe(other);
    expect(out[1]).toBe(plain);
  });
  it('сохранил → нашёл: размер переживает сохранение и открытие карты', () => {
    const saved = JSON.parse(JSON.stringify(fromFlowNodes(foldResized([node({ width: 280, height: 140 })], ['a']))));
    const [opened] = toFlowNodes(saved);
    expect(sizeStyle(opened.data)).toEqual({ width: 280, minHeight: 140 });
    expect(opened.position).toEqual({ x: 5, y: 6 });
  });
});
