import { describe, it, expect } from 'vitest';
import { afterColon } from './listText';

describe('afterColon', () => {
  it('обычное слово — со строчной', () => {
    expect(afterColon('Понять схемы')).toBe('понять схемы');
  });
  it('аббревиатура и имя режима остаются', () => {
    expect(afterColon('YSQ пройден')).toBe('YSQ пройден');
    expect(afterColon('Здоровый Взрослый крепнет')).toBe('Здоровый Взрослый крепнет');
  });
});
