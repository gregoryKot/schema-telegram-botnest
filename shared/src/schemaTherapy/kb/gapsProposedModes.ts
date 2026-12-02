// Дыры связей неофициальных режимов (K6 аудита справочника): реэкспорт из kb/gaps.ts, правила те же — только убывают.
import type { KbGap } from './gaps';

const HEALTHY = 'здоровый режим — цель работы, а не следствие схемы';
const PROPOSED_HEALTHY: KbGap = { kind: 'theory', why: HEALTHY };
const PROPOSED_CRITIC: KbGap = {
  kind: 'theory',
  why: 'Критик в табл. 1 Эдвардса (2022) описан через поведение взрослого рядом с ребёнком; со схемой статья его не связывает',
};
const PROPOSED_RUMINATION: KbGap = {
  kind: 'theory',
  why: 'руминация — процесс мышления; этот вариант Эдвардс (2022) не выводит из конкретной схемы',
};
const PROPOSED_COPING: KbGap = {
  kind: 'theory',
  why: 'копинг у Эдвардса (2022) описан без схемы, которую он обслуживает: связь без источника была бы догадкой',
};

/** Неофициальные режимы (#2079), которых не называет ни одна схема и ни один запрос. */
export const PROPOSED_MODES_WITHOUT_LINKS: Readonly<Record<string, KbGap>> = {
  desperate_child: {
    kind: 'theory',
    why: 'у Эдвардса (2022) режим смешивает в себе другие уязвимые режимы, своей схемы у него нет',
  },
  authentic_child: PROPOSED_HEALTHY,
  contented_child: PROPOSED_HEALTHY,
  playful_child: PROPOSED_HEALTHY,
  creative_child: PROPOSED_HEALTHY,
  self_pity_victim: PROPOSED_COPING,
  self_sacrificer: PROPOSED_COPING,
  passive_resistor: PROPOSED_COPING,
  rolling_stone: PROPOSED_COPING,
  spaced_out_protector: PROPOSED_COPING,
  deceptive_protector: PROPOSED_COPING,
  complaining_protector: PROPOSED_COPING,
  social_overcompensator: PROPOSED_COPING,
  comic_protector: PROPOSED_COPING,
  hypervigilant_clinger: PROPOSED_COPING,
  care_seeking: PROPOSED_COPING,
  detached_self_stimulator: PROPOSED_COPING,
  rebel: PROPOSED_COPING,
  over_analyzer: PROPOSED_RUMINATION,
  counterfactual_ruminator: PROPOSED_RUMINATION,
  post_mortem_ruminator: PROPOSED_RUMINATION,
  angry_ruminator: PROPOSED_RUMINATION,
  overcompensatory_daydreamer: PROPOSED_RUMINATION,
  neglectful_critic: PROPOSED_CRITIC,
  indulgent_critic: PROPOSED_CRITIC,
  naive_critic: PROPOSED_CRITIC,
  overanxious_critic: PROPOSED_CRITIC,
  overprotective_critic: PROPOSED_CRITIC,
  invalidating_critic: PROPOSED_CRITIC,
  rejecting_critic: PROPOSED_CRITIC,
  abandoning_critic: PROPOSED_CRITIC,
  blaming_critic: PROPOSED_CRITIC,
  shaming_critic: PROPOSED_CRITIC,
  controlling_critic: PROPOSED_CRITIC,
  abusive_critic: PROPOSED_CRITIC,
  chaotic_critic: PROPOSED_CRITIC,
};
