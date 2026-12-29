import { describe, it, expect } from 'vitest';
import { placeMenu } from './dropdownPlace';

const phone = { width: 390, height: 844 };

describe('placeMenu', () => {
  it('под якорем, когда места хватает', () => {
    expect(placeMenu({ left: 20, top: 100, bottom: 144 }, { width: 220, height: 280 }, phone)).toEqual({ left: 20, top: 148, origin: '0px 0px' });
  });
  it('не выходит за правый край экрана', () => {
    expect(placeMenu({ left: 300, top: 100, bottom: 144 }, { width: 260, height: 100 }, phone).left).toBe(390 - 8 - 260);
  });
  it('меню шире экрана прижато к левому полю', () => {
    expect(placeMenu({ left: 300, top: 100, bottom: 144 }, { width: 500, height: 100 }, phone).left).toBe(8);
  });
  it('внизу экрана открывается над якорем', () => {
    expect(placeMenu({ left: 20, top: 700, bottom: 744 }, { width: 220, height: 280 }, phone).top).toBe(700 - 4 - 280);
  });
  it('не влезает ни вниз, ни вверх — прижато к нижнему краю', () => {
    expect(placeMenu({ left: 20, top: 200, bottom: 244 }, { width: 220, height: 700 }, phone).top).toBe(844 - 8 - 700);
  });
  it('растёт из центра якоря: вниз — от верхней кромки, над якорем — от нижней', () => {
    expect(placeMenu({ left: 300, right: 344, top: 100, bottom: 144 }, { width: 220, height: 280 }, phone).origin).toBe('160px 0px');
    expect(placeMenu({ left: 20, right: 64, top: 700, bottom: 744 }, { width: 220, height: 280 }, phone).origin).toBe('22px 280px');
  });
  it('align end: правый край меню по краю кнопки; в узком окне — не левее поля', () => {
    expect(placeMenu({ left: 300, right: 340, top: 100, bottom: 144 }, { width: 220, height: 100 }, phone, 'end').left).toBe(120);
    expect(placeMenu({ left: 20, right: 60, top: 100, bottom: 144 }, { width: 220, height: 100 }, phone, 'end').left).toBe(8);
  });
  it('правый край колонки ближе края экрана: меню кончается на нём', () => {
    const wide = { width: 1440, height: 900 };
    const anchor = { left: 1341, right: 1381, top: 300, bottom: 340 };
    expect(placeMenu(anchor, { width: 220, height: 280 }, wide, 'start', 1381).left).toBe(1161);
    expect(placeMenu(anchor, { width: 220, height: 280 }, wide).left).toBe(1212); // без колонки — поле экрана
    expect(placeMenu({ ...anchor, left: 500 }, { width: 220, height: 280 }, wide, 'start', 1381).left).toBe(500);
  });
});
