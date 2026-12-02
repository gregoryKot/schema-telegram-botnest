import type { ModeGuide, Tr } from '../types';
import { buildProposedChildGuides } from './proposedChild';
import { buildProposedHealthyChildGuides } from './proposedHealthyChild';
import { buildProposedSurrenderGuides } from './proposedSurrender';
import { buildProposedAvoidanceGuides } from './proposedAvoidance';
import { buildProposedOvercompensationGuides } from './proposedOvercompensation';
import { buildProposedOvercompensationMoreGuides } from './proposedOvercompensationMore';
import { buildProposedRuminationGuides } from './proposedRumination';
import { buildProposedRuminationMoreGuides } from './proposedRuminationMore';
import { buildProposedOvercontrolGuides } from './proposedOvercontrol';

/** Разделы неофициальных режимов (#2079) в порядке PROPOSED_MODES. */
export const buildProposedModeGuides = (tr: Tr): ModeGuide[] =>
  [
    buildProposedChildGuides,
    buildProposedHealthyChildGuides,
    buildProposedSurrenderGuides,
    buildProposedAvoidanceGuides,
    buildProposedOvercompensationGuides,
    buildProposedOvercompensationMoreGuides,
    buildProposedRuminationGuides,
    buildProposedRuminationMoreGuides,
    buildProposedOvercontrolGuides,
  ].flatMap((build) => build(tr));
