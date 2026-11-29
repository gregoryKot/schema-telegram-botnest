// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import { buildTourSteps, findTarget } from './tourSteps';

const ty = (t: string) => t;
const vy = (_t: string, v: string) => v;

describe('buildTourSteps', () => {
  it('четыре шага по пути клиента; «вы» — во множественном', () => {
    expect(buildTourSteps(ty).map(s => s.id)).toEqual(['tracker', 'case', 'diary', 'records']);
    const v = buildTourSteps(vy);
    expect(v[0].text).toMatch(/Начните/);
    expect(v[1].text).toMatch(/разберите/);
    expect(v.map(s => s.text).join(' ')).not.toMatch(/\b(ты|тебе|начни|разбери)\b/i);
  });
});

describe('findTarget', () => {
  it('пропускает скрытый элемент и берёт первый видимый', () => {
    document.body.innerHTML = '<nav><a href="/diary" id="a">1</a></nav><nav><a href="/diary" id="b">2</a></nav>';
    const spy = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      const w = this.id === 'b' ? 50 : 0;
      return { width: w, height: w, top: 0, left: 0, right: w, bottom: w, x: 0, y: 0, toJSON: () => ({}) } as DOMRect;
    });
    expect(findTarget('nav a[href="/diary"]')?.id).toBe('b');
    expect(findTarget('[data-tour="nope"]')).toBeNull();
    spy.mockRestore();
  });
});
