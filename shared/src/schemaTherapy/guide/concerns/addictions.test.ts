// Запрос «Зависимости»: связи в полях (№30), реплики в обеих формах обращения, источник — Келлогг.
import { describe, expect, it } from 'vitest';
import { CONCERN_CATALOG } from '../../kb/catalogConcerns';
import { buildConcernGuides } from './all';

describe('запрос addictions', () => {
  const ty = buildConcernGuides((t) => t).find((c) => c.id === 'addictions');
  const vy = buildConcernGuides((_t, v) => v).find(
    (c) => c.id === 'addictions',
  );

  it('есть в каталоге как written и в списке статей', () => {
    expect(ty).toBeTruthy();
    expect(CONCERN_CATALOG.find((c) => c.id === 'addictions')?.status).toBe(
      'written',
    );
  });

  it('связывает режимы, схемы и техники полями', () => {
    expect(ty?.modeIds).toContain('detached_self_soother');
    expect(ty?.schemaIds?.length).toBeGreaterThan(0);
    expect(ty?.techniques).toEqual(
      expect.arrayContaining(['chairwork', 'substance_relationship_chairwork']),
    );
    expect(ty?.sources).toContain('Келлогг, гл. 8');
  });

  it('реплики различаются по форме обращения', () => {
    expect(ty?.voice?.length).toBeGreaterThan(0);
    expect(vy?.voice).not.toEqual(ty?.voice);
  });
});
