// Карта рисунков знаков, разведённых с чужими (записи «Для терапевта»); рисунки — PracticeSignsRedrawn*.tsx и PracticeSignsTalk.tsx.
import { ChairBacking, FeelingScale, RoleRow } from './PracticeSignsRedrawnMore';
import { QuietReply, ReturnedChoice } from './PracticeSignsTalk';
import { LooseKnot, MendedCup, SplitStep, ThresholdBell } from './PracticeSignsRedrawn';

export const PRACTICE_REDRAWN_ART = {
  mended_cup: MendedCup,
  loose_knot: LooseKnot,
  threshold_bell: ThresholdBell,
  split_step: SplitStep,
  feeling_scale: FeelingScale,
  chair_backing: ChairBacking,
  role_row: RoleRow,
  quiet_reply: QuietReply,
  returned_choice: ReturnedChoice,
};
