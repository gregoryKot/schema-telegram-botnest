// Рисунки знаков техник, добавленных после первых 14 (ключи — TECHNIQUE_OWN_SIGN_KEYS);
// часть таблицы guideSignDrawings.ts. Отдельный .ts: модуль компонентов экспортирует только компоненты.
import type { ReactElement } from 'react';
import type { TechniqueOwnSign } from '../../../../shared/src/theme/techniqueSignKeys';
import type { ArtProps } from './paper';
import {
  Ambivalence,
  Attune,
  Courtroom,
  Keepsake,
  SceneLook,
  Socratic,
  TalkInner,
  TalkNow,
  TalkSchema,
  TalkScreen,
  ThreeChairs,
  WarmSelf,
} from './TechniqueSignsScenes';
import {
  Activation,
  Approach,
  Defusion,
  DiarySheet,
  LevelsHeart,
  LifeLine,
  PebbleBowl,
  Pie,
  Rewind,
  ToleranceWindow,
  TryStep,
  Values,
} from './TechniqueSignsSteps';
import {
  CopingBypass,
  GuessMode,
  ModeFigures,
  NeedCycle,
  Scatter,
} from './TechniqueSignsArntz';
import {
  ModePlan,
  ParentVoice,
  PlanAhead,
  SafetyBubble,
  StormNeed,
} from './TechniqueSignsFarrell';
import {
  CriticMask,
  IfThen,
  IntimacyDialogue,
  ProbePhrase,
  RecentScene,
  ThreeParts,
  TraumaMap,
} from './TechniqueSignsHeath';
import {
  BalanceAxes,
  BodyModePositions,
  Genogram,
  StandAbove,
} from './TechniqueSignsRoediger';
import { FarewellChair } from './TechniqueSignsRoedigerImg';
import { DiaryColumns, SkillLadder } from './TechniqueSignsRoedigerSkills';
import { ResonanceSphere } from './TechniqueSignsRoedigerChairs';
import { FamilyBoard, FingerPuppets, InnerHouse } from './TechniqueSignsLuz';
import {
  BodyScan,
  BreathingSpace,
  HealthyLight,
  SchemaLens,
  SlowBreath,
} from './TechniqueSignsVreeswijk';
import { JugglingBalls, PauseTalk } from './TechniqueSignsMindful';
import { LifeColumns, RuptureMend } from './TechniqueSignsRafaeli';
import { TECHNIQUE_OWN_SIGN_ART_MORE } from './techniqueOwnSignDrawingsMore';
import { UnsaidChairs } from './TechniqueSignsKelloggGrief';
import { AssertiveVoice } from './TechniqueSignsKelloggAssert';
import { IllnessChairs } from './TechniqueSignsKelloggIllness';
import {
  PolarityBeam,
  TwoApproaches,
  ValuesChairs,
} from './TechniqueSignsKelloggNotes';
import { ForceField, LoveCommittee } from './TechniqueSignsKelloggDecision';

export const TECHNIQUE_OWN_SIGN_ART: Record<
  TechniqueOwnSign,
  (p: ArtProps) => ReactElement
> = {
  scene_look: SceneLook,
  talk_inner: TalkInner,
  talk_screen: TalkScreen,
  talk_schema: TalkSchema,
  talk_now: TalkNow,
  three_chairs: ThreeChairs,
  ambivalence: Ambivalence,
  courtroom: Courtroom,
  socratic: Socratic,
  attune: Attune,
  keepsake: Keepsake,
  warm_self: WarmSelf,
  diary_sheet: DiarySheet,
  pebble_bowl: PebbleBowl,
  try_step: TryStep,
  activation: Activation,
  approach: Approach,
  values: Values,
  life_line: LifeLine,
  window: ToleranceWindow,
  levels_heart: LevelsHeart,
  defusion: Defusion,
  pie: Pie,
  rewind: Rewind,
  scatter: Scatter,
  need_ring: NeedCycle,
  guess_mode: GuessMode,
  bypass: CopingBypass,
  figures: ModeFigures,
  mode_plan: ModePlan,
  plan_ahead: PlanAhead,
  bubble: SafetyBubble,
  parent_voice: ParentVoice,
  storm_need: StormNeed,
  mask: CriticMask,
  probe: ProbePhrase,
  intimacy: IntimacyDialogue,
  three_parts: ThreeParts,
  trauma_lines: TraumaMap,
  recent_scene: RecentScene,
  if_then: IfThen,
  family_tree: Genogram,
  finger_puppets: FingerPuppets,
  house_floors: InnerHouse,
  family_board: FamilyBoard,
  stand_above: StandAbove,
  balance_axes: BalanceAxes,
  side_seat: BodyModePositions,
  breathing_space: BreathingSpace,
  slow_breath: SlowBreath,
  body_scan: BodyScan,
  schema_lens: SchemaLens,
  healthy_light: HealthyLight,
  juggling_balls: JugglingBalls,
  pause_talk: PauseTalk,
  rupture_mend: RuptureMend,
  life_columns: LifeColumns,
  resonance_sphere: ResonanceSphere,
  farewell_chair: FarewellChair,
  skill_ladder: SkillLadder,
  diary_columns: DiaryColumns,
  ...TECHNIQUE_OWN_SIGN_ART_MORE,
  unsaid_chairs: UnsaidChairs,
  assertive_voice: AssertiveVoice,
  illness_chairs: IllnessChairs,
  love_committee: LoveCommittee,
  force_field: ForceField,
  values_chairs: ValuesChairs,
  two_approaches: TwoApproaches,
  polarity_beam: PolarityBeam,
};
