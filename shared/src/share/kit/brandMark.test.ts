// Знак продукта на canvas и в файле иконки (brandMark.ts): плитка, дуга с разрывом вверху
// справа и круг. Сверка favicon.svg и цветов с токенами — webapp/.../BrandMark.test.tsx.
import { describe, it, expect } from 'vitest';
import {
  ARC,
  ARC_D,
  BRAND_HEX,
  MARK_FIT,
  brandMarkSvg,
  drawBrandMark,
} from './brandMark';
import { mockCardCtx } from '../cards/canvas.test-helpers';

const draw = () => {
  const ctx = mockCardCtx();
  drawBrandMark(ctx, 10, 20, 64);
  return ctx;
};

describe('drawBrandMark', () => {
  it('плитка, дуга и круг цветами знака, без полосы фона; состояние контекста вернули', () => {
    const ctx = draw();
    expect(ctx.roundRect).toHaveBeenCalledWith(10, 20, 64, 64, 14);
    expect(ctx.moveTo).not.toHaveBeenCalled();
    expect(ctx.lineTo).not.toHaveBeenCalled();
    const [arc, core] = ctx.arc.mock.calls;
    expect(arc[3]).toBeCloseTo((ARC.from * Math.PI) / 180);
    expect(arc[4]).toBeCloseTo((ARC.to * Math.PI) / 180);
    expect(core[4]).toBeCloseTo(Math.PI * 2);
    expect(ctx.strokeStyle).toBe(BRAND_HEX.arc);
    expect(ctx.fillStyle).toBe(BRAND_HEX.core);
    expect(ctx.lineWidth).toBeCloseTo((ARC.width * MARK_FIT.scale * 64) / 512);
    expect(ctx.save).toHaveBeenCalledTimes(1);
    expect(ctx.restore).toHaveBeenCalledTimes(1);
  });
});

describe('brandMarkSvg', () => {
  it('белая скруглённая плитка, дуга и круг — и больше ничего', () => {
    const svg = brandMarkSvg();
    expect(svg).toContain(`rx="112" fill="${BRAND_HEX.paper}"`);
    expect(svg).toContain(`d="${ARC_D}" fill="none" stroke="${BRAND_HEX.arc}"`);
    expect(svg).toContain(`fill="${BRAND_HEX.core}"`);
    expect(svg.match(/<path/g)).toHaveLength(1);
  });

  it('bleed — квадрат без скругления (маску накладывает система)', () => {
    expect(brandMarkSvg({ bleed: true })).not.toContain('rx=');
  });

  it('дуга в SVG — та же, что выбрал владелец (вариант Б)', () => {
    expect(ARC_D).toBe('M367.9 237.7 A124 124 0 1 1 224.2 154.7');
  });
});
