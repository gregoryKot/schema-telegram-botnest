// rowForHash: хэш ссылки → строка визитки. Старый #about (строки «Обо мне» больше нет)
// не должен вести в никуда — ведёт в «Опору».
import { describe, it, expect } from 'vitest';
import { rowForHash } from './plaqueMeta';
import { WORK_THEMES } from './constants';

describe('rowForHash', () => {
  it('id строки раскрывает саму строку', () => {
    expect(rowForHash('trust')).toBe('trust');
    expect(rowForHash('prices')).toBe('prices');
  });

  it('якорь темы внутри «Работы» раскрывает «Работу»', () => {
    const theme = WORK_THEMES.find((t) => t.id)?.id;
    expect(theme && rowForHash(theme)).toBe('work');
  });

  it('старый #about ведёт в «Опору», а не в никуда', () => {
    expect(rowForHash('about')).toBe('trust');
  });

  it('незнакомый хэш — undefined', () => {
    expect(rowForHash('nope')).toBeUndefined();
  });
});
