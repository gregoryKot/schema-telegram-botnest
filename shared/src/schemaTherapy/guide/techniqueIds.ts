/** Первые 14 техник библиотеки (guide/techniques/{imagery,chairs,stance,homework}.ts). */
export type CoreTechniqueId =
  | 'imagery_rescripting'
  | 'future_imagery'
  | 'chairwork'
  | 'historical_role_play'
  | 'flashcards'
  | 'cognitive_work'
  | 'letters'
  | 'pattern_breaking'
  | 'mindfulness'
  | 'empathic_confrontation'
  | 'pros_cons'
  | 'mode_interview'
  | 'self_compassion'
  | 'healthy_adult_imagery';
/** Техники схема-терапии, добавленные позже (#1366). */
export type SchemaTechniqueId =
  | 'limited_reparenting'
  | 'limit_setting'
  | 'diagnostic_imagery'
  | 'safe_place_imagery'
  | 'mode_dialogue_imagery'
  | 'anger_expression'
  | 'mode_map'
  | 'schema_diary'
  | 'positive_data_log'
  | 'behavioral_experiment'
  | 'transitional_objects'
  | 'play_and_joy'
  | 'play_shared_haven'
  | 'body_grounding'
  | 'values_overview'
  | 'couple_mode_cycle'
  | 'online_chairwork';

/** Техники из других подходов (#1366): у записи заполнены `approach` и `pairsWith`. */
export type BorrowedTechniqueId =
  | 'behavioral_activation'
  | 'socratic_dialogue'
  | 'exposure'
  | 'chain_analysis'
  | 'distress_tolerance'
  | 'validation_levels'
  | 'defusion'
  | 'compassionate_self'
  | 'motivational_interviewing'
  | 'window_of_tolerance'
  | 'stop_rewind_explore'
  | 'life_line'
  | 'downward_arrow'
  | 'problem_solving'
  | 'slow_breathing';

/** Техники схема-терапии из Кембриджского руководства (пачка 7 карты). */
export type CambridgeTechniqueId =
  | 'schema_attunement'
  | 'responsibility_pie'
  | 'courtroom'
  | 'healthy_adult_three_chairs'
  | 'need_now_question';

/** Техники схема-терапии из книги Янга (пачка 8 карты). */
export type YoungTechniqueId = 'schema_dialogue';

/** Техники из книги Арнца и ван Гендерен о ПРЛ (карта «Арнц-ПРЛ»). */
export type ArntzTechniqueId =
  'current_role_play' | 'two_axis_check' | 'need_cycle' | 'guess_the_mode';

/** Техники из книги Арнтц и Якоб «Практическое руководство» (карта «Арнтц-Якоб»). */
export type ArntzJacobTechniqueId = 'coping_bypass' | 'mode_figures';

/** Техники из книги Хис и Стартап о креативных методах (карта «Хис-Стартап»). */
export type HeathTechniqueId =
  | 'creative_mode_work'
  | 'probe_phrases'
  | 'intimacy_dialogue'
  | 'three_parts_check_in'
  | 'trauma_map'
  | 'recent_event_imagery'
  | 'mental_contrasting_imagery';

/** Техники из книги Рёдигера, Стивенс и Брокмана (карта «Редигер»). */
export type RoedigerTechniqueId =
  | 'genogram'
  | 'perspective_change'
  | 'body_mode_positions'
  | 'farewell_imagery'
  | 'emotional_resonance_sphere'
  | 'self_regulation_toolkit'
  | 'mode_diary_tools';

/** Техники из книги Луз и соавторов о схема-терапии с детьми и подростками (карта «Дети»). */
export type LuzTechniqueId =
  'child_mode_play' | 'inner_house' | 'parental_presence' | 'family_mapping';
/** Техники из книги ван Фресвайк, Брурсен и Шуринк (карта «ван Фресвайк»). */
export type VreeswijkTechniqueId =
  | 'three_minute_breathing_space'
  | 'mindfulness_practices'
  | 'schema_awareness_practice'
  | 'healthy_modes_mindfulness'
  | 'mindful_juggling'
  | 'mindful_talk_with_close_ones';

/** Техники из книги Рафаэли, Бернштейн и Янга (карта «Рафаэли»). */
export type RafaeliTechniqueId = 'rupture_repair' | 'historical_life_review';
/** Техники из сборника Кахьи о нейроотличных клиентах (карта «Кахья»). */
export type KahyaTechniqueId = 'inner_home_resourcing';
/** Техники из книги Келлогга об «пустом стуле», критик (карта «Келлогг», пачка 7). */
export type KelloggCriticTechniqueId =
  'affirming_voice' | 'critic_argument_complexity';

/** Техники из книги Келлогга о «пустом стуле», полярности и сны (карта «Келлогг», пачка 9). */
export type KelloggDreamTechniqueId = 'dream_chairwork';
/** Техники из книги Келлогга о технике «пустого стула» (карта «Келлогг»). */
export type KelloggTechniqueId =
  | 'grief_chairwork'
  | 'assertiveness_rehearsal'
  | 'illness_chairwork'
  | 'protagonist_doubling'
  | 'supportive_committee_chairs'
  | 'decision_force_field'
  | 'substance_relationship_chairwork';

/** Техники из книги Фаррелл, Рейсс и Шоу (карта «Фаррелл») и тетради Фаррелл–Шоу (story_unmet_need). */
export type FarrellTechniqueId =
  | 'mode_management_plan'
  | 'healthy_adult_plan'
  | 'safety_bubble'
  | 'good_parent_script'
  | 'story_unmet_need';

/** Техники из тетради Фаррелл и Шоу (карта «Фаррелл-Шоу»). */
export type FarrellShawTechniqueId =
  'monitoring_cycle' | 'mode_awareness_summary' | 'progress_by_mode';

/** Техники из книги Симеоне-ДиФранческо, Редигер, Стивенс о схема-терапии пар (карта «Пары»). */
export type CouplesTechniqueId =
  | 'need_vs_wish'
  | 'mutual_reparenting'
  | 'couple_friendship'
  | 'couple_chairwork';

/** Техники из книги Стивенс и Рёдигер о схема-терапии отношений (карта «Стивенс-Рёдигер»). */
export type StevensTechniqueId = 'emotional_learning_inquiry';

/** Групповые упражнения из книги Райс и Фогель об эмпатической конфронтации (карта «Райс-Фогель»). */
export type ReissTechniqueId =
  'boundary_walk_demo' | 'detached_paper_masks' | 'double_asking';

/** Хвост цепочки: техники Стивенс–Рёдигер и Райс–Фогель. */
export type StevensReissTechniqueId = StevensTechniqueId | ReissTechniqueId;

/** Техники, заведённые по книге Симпсон о РПП (карта «Симпсон»). */
export type SimpsonTechniqueId =
  'positive_schema_building' | 'illness_chair_room';

/** Техника из библиотеки (guide/techniques/*). */
export type TechniqueId =
  | CoreTechniqueId
  | SchemaTechniqueId
  | CambridgeTechniqueId
  | YoungTechniqueId
  | ArntzTechniqueId
  | ArntzJacobTechniqueId
  | FarrellTechniqueId
  | FarrellShawTechniqueId
  | HeathTechniqueId
  | RoedigerTechniqueId
  | LuzTechniqueId
  | VreeswijkTechniqueId
  | RafaeliTechniqueId
  | KahyaTechniqueId
  | KelloggDreamTechniqueId
  | KelloggCriticTechniqueId
  | KelloggTechniqueId
  | CouplesTechniqueId
  | StevensReissTechniqueId
  | SimpsonTechniqueId
  | BorrowedTechniqueId;
