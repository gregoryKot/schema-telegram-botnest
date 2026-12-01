// Запрос «Пожилые клиенты»: связи полями (№30), реплики в обеих формах, источники — открытые работы Видлера.
import { describe, expect, it } from 'vitest';
import { CONCERN_CATALOG } from '../../kb/catalogConcerns';
import { buildConcernGuides } from './all';

describe('запрос older_adults', () => {
  const ty = buildConcernGuides((t) => t).find((c) => c.id === 'older_adults');
  const vy = buildConcernGuides((_t, v) => v).find(
    (c) => c.id === 'older_adults',
  );

  it('есть в каталоге как written и в списке статей', () => {
    expect(ty).toBeTruthy();
    expect(CONCERN_CATALOG.find((c) => c.id === 'older_adults')?.status).toBe(
      'written',
    );
  });

  it('связывает режимы, схемы и техники полями', () => {
    expect(ty?.modeIds).toContain('healthy_adult');
    expect(ty?.schemaIds?.length).toBeGreaterThan(0);
    expect(ty?.techniques).toEqual(
      expect.arrayContaining(['imagery_rescripting', 'chairwork']),
    );
    expect(ty?.sources).toContain('Видлер, 2016');
  });

  it('честно называет границы данных', () => {
    expect(ty?.essence).toContain('Данных мало');
  });

  it('реплики различаются по форме обращения', () => {
    expect(ty?.voice?.length).toBeGreaterThan(0);
    expect(vy?.voice).not.toEqual(ty?.voice);
  });
});
