import { describe, expect, it } from 'vitest';
import { ALL_SCHEMAS } from '../schemaTherapyData';
import {
  buildProposedSchemaGuides,
  modeSchemaLinks,
  schemaGuide,
} from '../guide';
import { getModeById } from '../schemaTherapyData';
import { getProposedModeById } from './modeProposed';
import { getProposedSchemaById, PROPOSED_SCHEMAS } from './schemaProposed';

const tr = (ty: string) => ty;
const guides = buildProposedSchemaGuides(tr);

describe('неофициальные схемы справочника (#2079)', () => {
  it('id не пересекаются с 20 схемами YSQ-R, раздел — у каждой, в порядке реестра', () => {
    const base = new Set(ALL_SCHEMAS.map((s) => s.id));
    expect(PROPOSED_SCHEMAS.filter((s) => base.has(s.id))).toEqual([]);
    expect(guides.map((g) => g.schemaId)).toEqual(
      PROPOSED_SCHEMAS.map((s) => s.id),
    );
  });

  it('потребность названа в тексте схемы, режимы связи существуют', () => {
    for (const g of guides) {
      const need = getProposedSchemaById(g.schemaId)!.need;
      expect(g.need.toLowerCase(), g.schemaId).toContain(need.toLowerCase());
      for (const m of g.modeIds)
        expect(
          getModeById(m) ?? getProposedModeById(m),
          `${g.schemaId} → ${m}`,
        ).toBeDefined();
    }
  });

  it('связь режим → неофициальная схема видна с листа режима, лист схемы находится', () => {
    expect(modeSchemaLinks('pretender').map((l) => l.name)).toEqual([
      'Несвязная идентичность',
      'Непостижимый мир',
    ]);
    expect(modeSchemaLinks('idealizer').map((l) => l.id)).toContain(
      'unfairness',
    );
    expect(schemaGuide(tr, 'unfairness')?.domainNote).toBe('');
    expect(schemaGuide(tr, 'нет такой')).toBeNull();
  });
});
