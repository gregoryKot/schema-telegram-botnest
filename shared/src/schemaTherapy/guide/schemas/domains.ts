import type { SchemaDomainGuide, SchemaDomainGuideBuilder } from '../types';
import { buildRejectionGuides } from './rejection';
import { buildAutonomyGuides } from './autonomy';
import { buildLimitsGuides } from './limits';
import { buildOtherDirectedGuides } from './otherDirected';
import { buildVigilanceGuides } from './vigilance';
import { withBookExtras } from './kahyaSchemas';
import { proposedModesOfSchema } from '../../content/modeProposedSchemas';

// Неофициальные режимы схемы — после официальных; ребро хранится в PROPOSED_MODE_SCHEMAS.
const withProposedModes = (d: SchemaDomainGuide): SchemaDomainGuide => ({
  ...d,
  schemas: d.schemas.map((s) => ({
    ...s,
    modeIds: [...s.modeIds, ...proposedModesOfSchema(s.schemaId)],
  })),
});

/** Домены схем в порядке справочника; к каждой схеме подмешаны вопросы о детстве и неофициальные режимы. */
export const SCHEMA_DOMAIN_BUILDERS: SchemaDomainGuideBuilder[] = [
  buildRejectionGuides,
  buildAutonomyGuides,
  buildLimitsGuides,
  buildOtherDirectedGuides,
  buildVigilanceGuides,
].map((build) => (tr) => withProposedModes(withBookExtras(build(tr))));
