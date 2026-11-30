import type { TechniqueGuideBuilder } from '../types';
import { buildRuptureRepairTechniques as buildBase } from './ruptureRepair';
import { ruptureApologyReiss } from '../practiceTherapistReissMore';

/** rupture_repair с дополнением Райс (гл. 10): извинение клиенту после своей ошибки. */
export const buildRuptureRepairTechniques: TechniqueGuideBuilder = (tr) =>
  buildBase(tr).map((t) =>
    t.id === 'rupture_repair'
      ? {
          ...t,
          more: [...(t.more ?? []), ...ruptureApologyReiss],
          sources: `${t.sources}, [Райс, гл. 10]`,
        }
      : t,
  );
