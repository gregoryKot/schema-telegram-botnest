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
import { buildProposedCriticGuides } from './proposedCritic';
import { buildProposedCriticAttuneGuides } from './proposedCriticAttune';
import { buildProposedCriticHarshGuides } from './proposedCriticHarsh';
import { buildProposedSmi3ChildGuides } from './proposedSmi3Child';
import { buildProposedSmi3ChildMoreGuides } from './proposedSmi3ChildMore';
import { buildProposedSmi3AngryGuides } from './proposedSmi3Angry';
import { buildProposedSmi3InversionGuides } from './proposedSmi3Inversion';
import { buildProposedLacyGuides } from './proposedLacy';
import { buildProposedSmi3CoherenceGuides } from './proposedSmi3Coherence';
import { withModeLiterature } from './modeLiteratureWrap';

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
    buildProposedCriticGuides,
    buildProposedCriticAttuneGuides,
    buildProposedCriticHarshGuides,
    buildProposedSmi3ChildGuides,
    buildProposedSmi3ChildMoreGuides,
    buildProposedSmi3AngryGuides,
    buildProposedSmi3InversionGuides,
    buildProposedLacyGuides,
    buildProposedSmi3CoherenceGuides,
  ]
    .flatMap((build) => build(tr))
    .map(withModeLiterature);
