// Бумага силуэта упражнения, пока грузится чанк, — тот же оттенок, что у листа-героя (ENTITY_LOOK).
// Карточки схемы и режима без выбора — листом своей семьи (глина, небо).
import { ENTITY_LOOK, type EntityId } from '../../../../shared/src/theme/entityLook';
import type { OpenExercise } from './useTaskLauncher';

const ENTITY_OF: Record<OpenExercise['ex'], EntityId> = {
  belief: 'belief_check',
  schema: 'schema_card',
  mode: 'mode_card',
  letter: 'letter',
  safe: 'safe_place',
  warm: 'warm_words',
  phrase: 'phrase_check',
  flashcard: 'sos',
  ysq: 'ysq',
  diary: 'diary',
};

export function exerciseHue(open: OpenExercise): number {
  return ENTITY_LOOK[ENTITY_OF[open.ex]].hue;
}

/** Открывается ли упражнение разворотом (ExScreen spread): письмо, место, проверка убеждения и карточка с уже
 *  выбранной схемой или режимом (вопросы, портрет). Силуэт той же формы — лист-герой слева на ≥1024, а не
 *  полоса во всю колонку, которая прыгает в лист, когда приходит чанк (ревью g6, правило скелетонов). */
export function exerciseSpread(open: OpenExercise): boolean {
  if (open.ex === 'schema' || open.ex === 'mode') return Boolean(open.id);
  return open.ex === 'belief' || open.ex === 'letter' || open.ex === 'safe';
}
