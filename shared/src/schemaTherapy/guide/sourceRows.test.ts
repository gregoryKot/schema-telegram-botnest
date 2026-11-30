import { describe, it, expect } from 'vitest';
import { sourceRows } from './sourceRows';

describe('sourceRows', () => {
  it('книга с полки — названием и главами; «бокс», «табл.», «рис.», «прил.» не показываются', () => {
    const { books, other } = sourceRows(
      '[Кембридж, гл. 13, бокс 13.3, табл. 1.1–1.2, гл. 14], [Арнтц ПРЛ, гл. 1–12, прил. A, З]',
    );
    expect(books).toEqual([
      {
        title: 'The Cambridge Guide to Schema Therapy, 2023',
        by: expect.stringContaining('Brockman'),
        where: 'гл. 13, гл. 14',
      },
      {
        title:
          'Схема-терапия пограничного расстройства личности, 2-е изд., 2021',
        by: 'А. Арнц, Х. ван Гендерен',
        where: 'гл. 1–12',
      },
    ]);
    expect(other).toBe('');
    expect(JSON.stringify(books)).not.toMatch(/бокс|табл|прил|рис/);
  });

  it('номер без слова продолжает главы; в начале — раздел; модули остаются', () => {
    expect(sourceRows('[Янг, гл. 6, 9, боксы 6.1, 6.2]').books[0].where).toBe(
      'гл. 6, 9',
    );
    expect(sourceRows('[Арнтц, 4.3.2, 5.4.3]').books[0].where).toBe(
      'разд. 4.3.2, 5.4.3',
    );
    expect(sourceRows('[Фаррелл-Шоу, модуль 2]').books[0].where).toBe(
      'модуль 2',
    );
  });

  it('одна книга из двух меток — одна строка без повторов глав', () => {
    expect(
      sourceRows('[Янг, гл. 1], [Хис, гл. 2], [Янг, гл. 1, 3]').books.map(
        (b) => b.where,
      ),
    ).toEqual(['гл. 1, 3', 'гл. 2']);
  });

  it('ссылка не с полки — как есть; библиография вне скобок — в `other` без висячих запятых', () => {
    const { books, other } = sourceRows(
      'Linehan M. DBT Skills, 2015, [Линехан, 1993], [Янг]',
    );
    expect(books[0]).toEqual({ title: 'Линехан, 1993' });
    expect(books[1].where).toBeUndefined();
    expect(other).toBe('Linehan M. DBT Skills, 2015');
  });
});
