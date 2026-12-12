import type { TechniqueId } from '../techniqueIds';
import { angryChildMore } from './angryChildRoedigerRescript';
import { splitAngryChild23 } from './moreSplitAngryChild';

/** «Подробнее» к angry_child по Арнтц и Якоб, гл. 2.2.4, 7.1.4, 7.5, 8.3.1, 8.5. */
const angryChildArntzMore: string[] = [...splitAngryChild23];

/** Все «Подробнее» к режиму angry_child. */
export const angryChildMoreAll: string[] = [
  ...angryChildMore,
  ...angryChildArntzMore,
];

/** «Ещё техники» angry_child: «за и против» и сократовский диалог — по Арнтц, 7.5. */
export const angryChildMoreTechniques: TechniqueId[] = [
  'body_mode_positions',
  'flashcards',
  'distress_tolerance',
  'pros_cons',
  'socratic_dialogue',
  'play_and_joy',
  'child_mode_play',
];
