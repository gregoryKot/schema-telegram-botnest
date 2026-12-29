import { describe, it, expect } from 'vitest';
import { READABLE_ZOOM, fitZoom, mainNodeId, viewerFitPlan } from './viewerFit';
import { PHONE_OPEN_ZOOM, leftmost, phoneStartView } from './phoneStart';

describe('viewerFitPlan — начальный вид карты у клиента', () => {
  const phone = { w: 390, h: 650 };
  it('телефон: широкая карта целиком нечитаема — открываем фрагмент', () => {
    expect(fitZoom(phone, { w: 1000, h: 500 })).toBeLessThan(READABLE_ZOOM);
    expect(viewerFitPlan(phone, { w: 1000, h: 500 })).toBe('focus');
  });
  it('телефон: маленькая карта входит читаемой — показываем целиком', () => {
    expect(viewerFitPlan(phone, { w: 240, h: 300 })).toBe('all');
  });
  it('планшет и компьютер: всегда целиком', () => {
    expect(viewerFitPlan({ w: 768, h: 900 }, { w: 3000, h: 2000 })).toBe('all');
    expect(viewerFitPlan({ w: 1280, h: 800 }, { w: 1000, h: 500 })).toBe('all');
  });
  it('карта без размера (фигуры не измерены) не делит на ноль', () => {
    expect(fitZoom(phone, { w: 0, h: 0 })).toBe(1);
  });
});

describe('phoneStartView — открытие карты на телефоне терапевта', () => {
  const pane = { w: 390, h: 600 };
  const first = { x: 100, y: 40, width: 180, height: 60 };
  it('маленькая карта вписывается целиком', () => {
    expect(phoneStartView(pane, { w: 260, h: 200 }, first)).toBe('all');
  });
  it('большая: левая фигура у края, подпись не мельче 12px', () => {
    const view = phoneStartView(pane, { w: 1200, h: 300 }, first);
    if (view === 'all') throw new Error('ждали фрагмент');
    expect(view.zoom * 13.5).toBeCloseTo(12);
    expect(first.x * view.zoom + view.x).toBeCloseTo(16);
    expect((first.y + first.height / 2) * PHONE_OPEN_ZOOM + view.y).toBeCloseTo(300);
  });
  it('первая — самая левая фигура', () => {
    expect(leftmost([{ position: { x: 5 } }, { position: { x: -3 } }]).position.x).toBe(-3);
  });
  it('пустая карта', () => {
    expect(phoneStartView(pane, { w: 0, h: 0 }, undefined)).toBe('all');
  });
});

describe('mainNodeId — главная фигура карты', () => {
  const nodes = [{ id: 't', type: 'trigger' }, { id: 'c', type: 'child' }, { id: 'p', type: 'coping' }];
  const edges = [{ source: 't', target: 'c' }, { source: 'c', target: 'p' }];
  it('фигура с наибольшим числом связей', () => {
    expect(mainNodeId(nodes, edges)).toBe('c');
  });
  it('колесо потребностей главнее числа связей', () => {
    expect(mainNodeId([...nodes, { id: 'w', type: 'needs' }], edges)).toBe('w');
  });
  it('без связей — первая фигура; пустая карта — undefined', () => {
    expect(mainNodeId(nodes, [])).toBe('t');
    expect(mainNodeId([], [])).toBeUndefined();
  });
});
