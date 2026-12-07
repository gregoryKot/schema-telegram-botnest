import * as ac from './arntzConceptMore';
import { HELPLESS_SURRENDER_REF } from './modeGroupShared';

/** Образцы гл. 2.1.3: жалующийся Защитник — Избегающему, показной гнев — Сердитому; образец капитуляции — Послушному, Беспомощному — ссылка на него. */
export const CONCEPT: Record<string, string[]> = {
  avoidant_protector: ac.avoidanceArntzConcept.slice(0, 1),
  angry_protector: ac.avoidanceArntzConcept.slice(1),
  compliant_surrenderer: ac.surrenderArntzConcept,
  helpless_surrenderer: [HELPLESS_SURRENDER_REF],
};
