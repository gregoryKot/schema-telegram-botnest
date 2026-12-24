// Бэк не импортирует shared: src/bot/plural.ts — зеркало pluralRu (для чисел ≥ 0).
import { describe, expect, it } from 'vitest';
import { plural } from '../../../src/bot/plural';
import { pluralRu } from '../../../shared/src/utils/pluralRu';

describe('склонение: бэк и shared', () => {
  it('одинаковы для 0…1000', () => {
    for (let n = 0; n <= 1000; n++)
      expect(pluralRu(n, 'a', 'b', 'c'), String(n)).toBe(plural(n, 'a', 'b', 'c'));
  });
});
