// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { readCoupleNames } from './readCoupleNames';
import { readViewport } from './readViewport';

beforeEach(() => localStorage.clear());

describe('чтение локальных настроек карты', () => {
  it('вид холста: число строкой или битый JSON — нет вида', () => {
    localStorage.setItem('v', '{"x":0,"y":0,"zoom":"1"}');
    expect(readViewport('v')).toBeNull();
    localStorage.setItem('v', '{');
    expect(readViewport('v')).toBeNull();
    localStorage.setItem('v', '{"x":1,"y":2,"zoom":1}');
    expect(readViewport('v')).toEqual({ x: 1, y: 2, zoom: 1 });
  });

  it('имена пары: не строка — имя по умолчанию', () => {
    localStorage.setItem('n', '{"a":5,"b":"Ира"}');
    expect(readCoupleNames('n')).toEqual({ a: 'Партнёр А', b: 'Ира' });
  });
});
