import { describe, expect, it } from 'vitest';
import { cleanText, wrapText } from './wrap';

const byLength = (s: string) => s.length;

describe('wrapText', () => {
  it('переносит по словам и держит абзацы', () => {
    expect(wrapText('раз два три\n\nчетыре', 7, byLength)).toEqual(['раз два', 'три', '', 'четыре']);
  });

  it('слово длиннее строки режет без потерь', () => {
    const text = 'я ааааааааааа б';
    const lines = wrapText(text, 4, byLength);
    expect(lines.every((l) => l.length <= 4)).toBe(true);
    expect(lines.join('').replace(/ /g, '')).toBe(text.replace(/ /g, ''));
  });
});

describe('cleanText', () => {
  it('убирает эмодзи, которых нет в шрифте, и оставляет ё, «» и тире', () => {
    expect(cleanText('Всё 🙂 «хорошо» — да')).toBe('Всё «хорошо» — да');
  });
});
