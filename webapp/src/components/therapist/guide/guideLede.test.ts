import { describe, it, expect } from 'vitest';
import { splitLede } from './guideLede';

describe('splitLede', () => {
  it('в шапке первая фраза, остаток — абзацем под ней; одна фраза — без остатка', () => {
    expect(splitLede('Первая фраза. Вторая фраза! Третья.')).toEqual({ head: 'Первая фраза.', rest: 'Вторая фраза! Третья.' });
    expect(splitLede('  Одна фраза.  ')).toEqual({ head: 'Одна фраза.', rest: '' });
    expect(splitLede('')).toEqual({ head: '', rest: '' });
  });

  it('метка книги и «гл. 9» фразу не рвут', () => {
    expect(splitLede('Это схема (гл. 9). [Арнтц, 5.1] Дальше текст.')).toEqual({ head: 'Это схема (гл. 9). [Арнтц, 5.1]', rest: 'Дальше текст.' });
  });
});
