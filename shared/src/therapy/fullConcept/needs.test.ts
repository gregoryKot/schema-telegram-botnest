import { describe, expect, it } from 'vitest';
import { getSchemaById } from '../../schemaTherapy/schemaTherapyData';
import { NEED_ORDER } from '../../needs/types';
import { FC_NEEDS } from './ids';
import { FC_NEED_LINKS } from './needs';

describe('девять потребностей полной концептуализации', () => {
  it('каждая связана с потребностью продукта и с настоящими схемами', () => {
    for (const id of FC_NEEDS) {
      const link = FC_NEED_LINKS[id];
      expect(NEED_ORDER).toContain(link.needId);
      expect(link.schemaIds.length).toBeGreaterThan(0);
      for (const schemaId of link.schemaIds)
        expect(getSchemaById(schemaId), schemaId).toBeDefined();
    }
  });
});
