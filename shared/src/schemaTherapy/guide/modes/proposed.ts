import type { ModeGuide, Tr } from '../types';
import { buildProposedSurrenderGuides } from './proposedSurrender';
import { buildProposedAvoidanceGuides } from './proposedAvoidance';
import { buildProposedOvercompensationGuides } from './proposedOvercompensation';
import { buildProposedOvercompensationMoreGuides } from './proposedOvercompensationMore';
import { buildProposedRuminationGuides } from './proposedRumination';
import { buildProposedRuminationMoreGuides } from './proposedRuminationMore';

/** Разделы неофициальных режимов (#2079) в порядке PROPOSED_MODES. */
export const buildProposedModeGuides = (tr: Tr): ModeGuide[] =>
  [
    buildProposedSurrenderGuides,
    buildProposedAvoidanceGuides,
    buildProposedOvercompensationGuides,
    buildProposedOvercompensationMoreGuides,
    buildProposedRuminationGuides,
    buildProposedRuminationMoreGuides,
  ].flatMap((build) => build(tr));
