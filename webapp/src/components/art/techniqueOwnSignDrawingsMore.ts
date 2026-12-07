import type { ReactElement } from 'react';
import type { TechniqueOwnSignMore } from '../../../../shared/src/theme/techniqueSignKeysMore';
import type { ArtProps } from './paper';
import { BalanceGrid, SchemaPair } from './TechniqueSignsSimpsonNotes';
import { PhaseSteps, GroupRing } from './TechniqueSignsSimpsonD';
import { TECHNIQUE_OWN_SIGN_ART_TAIL } from './techniqueOwnSignDrawingsTail';
import { RoomChair, BlockWall } from './TechniqueSignsSimpsonZ';
import { StuckGate, ChemistryPair } from './TechniqueSignsSimpsonI';
import {
  GroupFormats,
  GroupInpatient,
  GroupBriefSteps,
  GroupDepth,
} from './TechniqueSignsGroupFormats';
import * as couples from './TechniqueSignsCouples';
import { ModePage, MonitorRing, ReviewRows } from './TechniqueSignsFarrellShaw';
import { SentenceGap } from './TechniqueSignsStevens';
import {
  AngerAxes,
  DoubleAsk,
  DropoutPlan,
  EdgeLine,
  PaperMasks,
} from './TechniqueSignsReissAll';

export const TECHNIQUE_OWN_SIGN_ART_MORE: Record<
  TechniqueOwnSignMore,
  (p: ArtProps) => ReactElement
> = {
  need_wish: couples.NeedWish,
  mutual_hold: couples.MutualHold,
  friend_pair: couples.FriendPair,
  couple_chairs: couples.CoupleChairs,
  monitor_ring: MonitorRing,
  mode_page: ModePage,
  review_rows: ReviewRows,
  sentence_gap: SentenceGap,
  edge_line: EdgeLine,
  paper_masks: PaperMasks,
  double_ask: DoubleAsk,
  dropout_plan: DropoutPlan,
  anger_axes: AngerAxes,
  balance_grid: BalanceGrid,
  schema_pair: SchemaPair,
  phase_steps: PhaseSteps,
  group_ring: GroupRing,
  ...TECHNIQUE_OWN_SIGN_ART_TAIL,
  room_chair: RoomChair,
  block_wall: BlockWall,
  stuck_gate: StuckGate,
  chemistry_pair: ChemistryPair,
  group_formats: GroupFormats,
  group_inpatient: GroupInpatient,
  group_brief_steps: GroupBriefSteps,
  group_depth: GroupDepth,
};
