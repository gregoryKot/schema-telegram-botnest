import {
  avoidanceArntzConcept,
  surrenderArntzConcept,
} from './arntzConceptMore';

/** Образцы гл. 2.1.3: жалующийся Защитник — Избегающему, показной гнев — Сердитому; один образец капитуляции — обоим капитулянтам. */
export const CONCEPT: Record<string, string[]> = {
  avoidant_protector: avoidanceArntzConcept.slice(0, 1),
  angry_protector: avoidanceArntzConcept.slice(1),
  compliant_surrenderer: surrenderArntzConcept,
  helpless_surrenderer: surrenderArntzConcept,
};
