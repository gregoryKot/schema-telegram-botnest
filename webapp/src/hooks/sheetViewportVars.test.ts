import { describe, expect, it } from 'vitest';
import { sheetViewportVars } from './useVisualViewportHeight';

describe('sheetViewportVars', () => {
  it('клавиатура открыта: лист поднимается на закрытую высоту', () => {
    expect(sheetViewportVars({ height: 400, offsetTop: 0 }, 700, 1)).toEqual({ '--vvt': '0px', '--vvh': '400px', '--kb': '300px' });
  });
  it('iOS сдвинула видимую область — сдвиг не считается клавиатурой', () => {
    expect(sheetViewportVars({ height: 400, offsetTop: 100 }, 700, 1)).toEqual({ '--vvt': '100px', '--vvh': '400px', '--kb': '200px' });
  });
  it('клавиатуры нет — отступа нет и не бывает отрицательного', () => {
    expect(sheetViewportVars({ height: 720, offsetTop: 0 }, 700, 1)).toEqual({ '--vvt': '0px', '--vvh': '720px', '--kb': '0px' });
  });
  it('увеличение щипком и отсутствие visualViewport — ничего не ставим', () => {
    expect(sheetViewportVars({ height: 350, offsetTop: 0 }, 700, 2)).toEqual({});
    expect(sheetViewportVars(null, 700, 1)).toEqual({});
  });
});
