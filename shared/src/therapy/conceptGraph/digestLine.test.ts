import { describe, it, expect } from 'vitest';
import { digestLineParts } from './digestLine';
import type { DigestItem } from './conceptDigestModel';

describe('digestLineParts', () => {
  it('пустой список — пустая строка', () => {
    expect(digestLineParts([])).toEqual([]);
  });

  it('запятая между сущностями, знак у первой серии одного знака, после последней её нет', () => {
    const items: DigestItem[] = [
      { text: 'Покинутость', sign: 'strokes' },
      { text: 'Недоверие', sign: 'strokes' },
      { text: 'Неуспешность', sign: 'leaf' },
    ];
    expect(digestLineParts(items)).toEqual([
      {
        kind: 'item',
        text: 'Покинутость',
        sign: 'strokes',
        sep: true,
        arrow: false,
      },
      {
        kind: 'item',
        text: 'Недоверие',
        sign: undefined,
        sep: true,
        arrow: false,
      },
      {
        kind: 'item',
        text: 'Неуспешность',
        sign: 'leaf',
        sep: false,
        arrow: false,
      },
    ]);
  });

  it('стрелка прилипает к сущности перед ней; подпись серию рвёт и запятую не получает', () => {
    const items: DigestItem[] = [
      { text: 'Режим А', sign: 'leaf' },
      { text: '→', plain: 'arrow' },
      { text: 'Режим Б', sign: 'leaf' },
      { text: '✗ блокированы:', plain: 'caption' },
      { text: 'Привязанность', sign: 'leaf' },
    ];
    expect(digestLineParts(items)).toEqual([
      { kind: 'item', text: 'Режим А', sign: 'leaf', sep: false, arrow: true },
      { kind: 'item', text: 'Режим Б', sign: 'leaf', sep: false, arrow: false },
      { kind: 'caption', text: '✗ блокированы:' },
      {
        kind: 'item',
        text: 'Привязанность',
        sign: 'leaf',
        sep: false,
        arrow: false,
      },
    ]);
  });

  it('стрелка без сущности перед ней остаётся одинокой', () => {
    expect(digestLineParts([{ text: '→', plain: 'arrow' }])).toEqual([
      { kind: 'arrow' },
    ]);
  });
});
