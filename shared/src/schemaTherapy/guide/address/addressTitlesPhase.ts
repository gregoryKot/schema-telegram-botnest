import type { PhaseGuide } from '../phases/types';
import type { Titles } from './addressTitles';

/** Заголовки разделов листа вкладки «Путь терапии» — как на листе (PhaseGuideSheet). */
export const PHASE_TITLES: Titles<PhaseGuide> = {
  goal: 'Суть фазы',
  essence: 'Что происходит',
  timing: 'Сроки',
  tasks: 'Что делать',
  points: 'Главное',
  stages: 'Фазы и сроки',
  stance: 'Позиция терапевта и ограниченное родительство',
  modeIds: 'Режимы в фокусе',
  techniques: 'Типичные техники',
  noteIds: 'Для терапевта',
  transition: 'Признаки перехода дальше',
  mistakes: 'Частые ошибки',
  caveats: 'Оговорки',
  variants: 'Где книги расходятся',
  stuck: 'Где застревают',
  voice: 'Что сказать клиенту',
  more: 'Подробнее',
};
