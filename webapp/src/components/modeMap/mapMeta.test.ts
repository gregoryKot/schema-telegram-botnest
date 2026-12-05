import { describe, expect, it } from 'vitest';
import { mapCardMeta, mapEditedLabel } from './mapMeta';

describe('mapEditedLabel — подпись листа карты', () => {
  it('день правки строчными', () => {
    expect(mapEditedLabel('2020-11-27T10:00:00.000Z')).toMatch(/^изменена 27 ноя/);
    expect(mapEditedLabel(new Date().toISOString())).toBe('изменена сегодня');
  });

  it('нечитаемая дата — пусто', () => {
    expect(mapEditedLabel('нет')).toBe('');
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
