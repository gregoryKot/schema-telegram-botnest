// Знак листа техники: у каждой свой, общих между техниками нет (guideSignsModel.test.tsx).
// Первые 14 — GuideSignsTechniques.tsx и мотивы кабинета, остальные — TechniqueSigns*.tsx.
import type {
  BorrowedTechniqueId,
  CambridgeTechniqueId,
  CoreTechniqueId,
  SchemaTechniqueId,
  TechniqueId,
  YoungTechniqueId,
  ArntzTechniqueId,
  ArntzJacobTechniqueId,
  FarrellTechniqueId,
  HeathTechniqueId,
  RoedigerTechniqueId,
  LuzTechniqueId,
  VreeswijkTechniqueId,
  RafaeliTechniqueId,
  KahyaTechniqueId,
  KelloggCriticTechniqueId,
  KelloggDreamTechniqueId,
  FarrellShawTechniqueId,
  CouplesTechniqueId,
  StevensTechniqueId,
  ReissTechniqueId,
  KelloggTechniqueId,
  SimpsonTechniqueId,
} from '../../../../shared/src/schemaTherapy/guide/techniqueIds';
import type { GuideSign } from './guideSignsModel';

export const CORE_TECHNIQUE_SIGN: Record<CoreTechniqueId, GuideSign> = {
  imagery_rescripting: 'rescript',
  future_imagery: 'horizon',
  chairwork: 'two_chairs',
  historical_role_play: 'talk_past',
  flashcards: 'flashcard',
  cognitive_work: 'pebbles',
  letters: 'sheets',
  pattern_breaking: 'pattern_steps',
  mindfulness: 'breath',
  empathic_confrontation: 'heart_frame',
  pros_cons: 'scales',
  mode_interview: 'spotlight',
  self_compassion: 'heart',
  healthy_adult_imagery: 'grown',
};

const SCHEMA_TECHNIQUE_SIGN: Record<SchemaTechniqueId, GuideSign> = {
  limited_reparenting: 'child_care',
  limit_setting: 'limits',
  diagnostic_imagery: 'scene_look',
  safe_place_imagery: 'haven',
  mode_dialogue_imagery: 'talk_inner',
  anger_expression: 'flare',
  mode_map: 'cluster',
  schema_diary: 'diary_sheet',
  positive_data_log: 'pebble_bowl',
  behavioral_experiment: 'try_step',
  transitional_objects: 'keepsake',
  play_and_joy: 'together',
  play_shared_haven: 'leaf',
  body_grounding: 'grounded',
  values_overview: 'values',
  couple_mode_cycle: 'ribbon',
  online_chairwork: 'talk_screen',
};

const BORROWED_TECHNIQUE_SIGN: Record<BorrowedTechniqueId, GuideSign> = {
  behavioral_activation: 'activation',
  socratic_dialogue: 'socratic',
  exposure: 'approach',
  chain_analysis: 'beads',
  distress_tolerance: 'pause',
  validation_levels: 'levels_heart',
  defusion: 'defusion',
  compassionate_self: 'warm_self',
  motivational_interviewing: 'ambivalence',
  window_of_tolerance: 'window',
  stop_rewind_explore: 'rewind',
  life_line: 'life_line',
  downward_arrow: 'layers',
  problem_solving: 'solve_paths',
  slow_breathing: 'slow_breath',
};

const CAMBRIDGE_TECHNIQUE_SIGN: Record<CambridgeTechniqueId, GuideSign> = {
  schema_attunement: 'attune',
  responsibility_pie: 'pie',
  courtroom: 'courtroom',
  healthy_adult_three_chairs: 'three_chairs',
  need_now_question: 'cup',
};

const YOUNG_TECHNIQUE_SIGN: Record<YoungTechniqueId, GuideSign> = {
  schema_dialogue: 'talk_schema',
};

const ARNTZ_TECHNIQUE_SIGN: Record<ArntzTechniqueId, GuideSign> = {
  current_role_play: 'talk_now',
  two_axis_check: 'scatter',
  need_cycle: 'need_ring',
  guess_the_mode: 'guess_mode',
};

const ARNTZ_JACOB_TECHNIQUE_SIGN: Record<ArntzJacobTechniqueId, GuideSign> = {
  coping_bypass: 'bypass',
  mode_figures: 'figures',
};

const FARRELL_TECHNIQUE_SIGN: Record<FarrellTechniqueId, GuideSign> = {
  mode_management_plan: 'mode_plan',
  healthy_adult_plan: 'plan_ahead',
  safety_bubble: 'bubble',
  good_parent_script: 'parent_voice',
  story_unmet_need: 'storm_need',
};

const FARRELL_SHAW_TECHNIQUE_SIGN: Record<FarrellShawTechniqueId, GuideSign> = {
  monitoring_cycle: 'monitor_ring',
  mode_awareness_summary: 'mode_page',
  progress_by_mode: 'review_rows',
};

const HEATH_TECHNIQUE_SIGN: Record<HeathTechniqueId, GuideSign> = {
  creative_mode_work: 'mask',
  probe_phrases: 'probe',
  intimacy_dialogue: 'intimacy',
  trauma_map: 'trauma_lines',
  recent_event_imagery: 'recent_scene',
  mental_contrasting_imagery: 'if_then',
  three_parts_check_in: 'three_parts',
};

const ROEDIGER_TECHNIQUE_SIGN: Record<RoedigerTechniqueId, GuideSign> = {
  genogram: 'family_tree',
  perspective_change: 'stand_above',
  emotional_resonance_sphere: 'resonance_sphere',
  farewell_imagery: 'farewell_chair',
  self_regulation_toolkit: 'skill_ladder',
  mode_diary_tools: 'diary_columns',
  body_mode_positions: 'side_seat',
};

const LUZ_TECHNIQUE_SIGN: Record<LuzTechniqueId, GuideSign> = {
  child_mode_play: 'finger_puppets',
  inner_house: 'house_floors',
  family_mapping: 'family_board',
  parental_presence: 'roots',
};
const VREESWIJK_TECHNIQUE_SIGN: Record<VreeswijkTechniqueId, GuideSign> = {
  three_minute_breathing_space: 'breathing_space',
  mindfulness_practices: 'body_scan',
  schema_awareness_practice: 'schema_lens',
  healthy_modes_mindfulness: 'healthy_light',
  mindful_juggling: 'juggling_balls',
  mindful_talk_with_close_ones: 'pause_talk',
};

const RAFAELI_TECHNIQUE_SIGN: Record<RafaeliTechniqueId, GuideSign> = {
  rupture_repair: 'rupture_mend',
  historical_life_review: 'life_columns',
};
const KAHYA_TECHNIQUE_SIGN: Record<KahyaTechniqueId, GuideSign> = {
  inner_home_resourcing: 'shelter',
};
const KELLOGG_CRITIC_TECHNIQUE_SIGN: Record<
  KelloggCriticTechniqueId,
  GuideSign
> = {
  affirming_voice: 'need_expression',
  critic_argument_complexity: 'chatter',
};
const KELLOGG_DREAM_TECHNIQUE_SIGN: Record<KelloggDreamTechniqueId, GuideSign> =
  { dream_chairwork: 'balance_axes' };

const COUPLES_TECHNIQUE_SIGN: Record<CouplesTechniqueId, GuideSign> = {
  need_vs_wish: 'need_wish',
  mutual_reparenting: 'mutual_hold',
  couple_friendship: 'friend_pair',
  couple_chairwork: 'couple_chairs',
};
const STEVENS_TECHNIQUE_SIGN: Record<StevensTechniqueId, GuideSign> = {
  emotional_learning_inquiry: 'sentence_gap',
};
const REISS_TECHNIQUE_SIGN: Record<ReissTechniqueId, GuideSign> = {
  boundary_walk_demo: 'edge_line',
  detached_paper_masks: 'paper_masks',
  double_asking: 'double_ask',
};
const KELLOGG_TECHNIQUE_SIGN: Record<KelloggTechniqueId, GuideSign> = {
  grief_chairwork: 'unsaid_chairs',
  assertiveness_rehearsal: 'assertive_voice',
  illness_chairwork: 'illness_chairs',
  supportive_committee_chairs: 'love_committee',
  decision_force_field: 'force_field',
  protagonist_doubling: 'join',
  substance_relationship_chairwork: 'coping_surrender',
};
const SIMPSON_TECHNIQUE_SIGN: Record<SimpsonTechniqueId, GuideSign> = {
  positive_schema_building: 'schema_pair',
  illness_chair_room: 'room_chair',
};

export const TECHNIQUE_SIGN: Record<TechniqueId, GuideSign> = {
  ...CORE_TECHNIQUE_SIGN,
  ...SCHEMA_TECHNIQUE_SIGN,
  ...CAMBRIDGE_TECHNIQUE_SIGN,
  ...YOUNG_TECHNIQUE_SIGN,
  ...ARNTZ_TECHNIQUE_SIGN,
  ...ARNTZ_JACOB_TECHNIQUE_SIGN,
  ...FARRELL_TECHNIQUE_SIGN,
  ...HEATH_TECHNIQUE_SIGN,
  ...ROEDIGER_TECHNIQUE_SIGN,
  ...LUZ_TECHNIQUE_SIGN,
  ...VREESWIJK_TECHNIQUE_SIGN,
  ...RAFAELI_TECHNIQUE_SIGN,
  ...KAHYA_TECHNIQUE_SIGN,
  ...KELLOGG_CRITIC_TECHNIQUE_SIGN,
  ...KELLOGG_DREAM_TECHNIQUE_SIGN,
  ...COUPLES_TECHNIQUE_SIGN,
  ...STEVENS_TECHNIQUE_SIGN,
  ...REISS_TECHNIQUE_SIGN,
  ...KELLOGG_TECHNIQUE_SIGN,
  ...SIMPSON_TECHNIQUE_SIGN,
  ...FARRELL_SHAW_TECHNIQUE_SIGN,
  ...BORROWED_TECHNIQUE_SIGN,
};
