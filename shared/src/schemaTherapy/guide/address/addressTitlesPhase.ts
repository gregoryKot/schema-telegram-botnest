import type { PhaseGuide } from '../phases/types';
import type { Titles } from './addressTitles';
import { RELATED_GROUP_TITLE } from './addressSlots';

/** Заголовки разделов листа вкладки «Путь терапии» — как на листе (PhaseGuideSheet). */
export const PHASE_TITLES: Titles<PhaseGuide> = {
  goal: 'Суть фазы',
  essence: 'Что происходит',
  timing: 'Сроки',
  tasks: 'Что делать',
  points: 'Главное',
  stages: 'Фазы и сроки',
  stance: 'Позиция терапевта и ограниченное родительство',
  modeIds: RELATED_GROUP_TITLE.mode,
  techniques: RELATED_GROUP_TITLE.technique,
  noteIds: RELATED_GROUP_TITLE.note,
  transition: 'Признаки перехода дальше',
  mistakes: 'Частые ошибки',
  caveats: 'Оговорки',
  variants: 'Где книги расходятся',
  stuck: 'Где застревают',
  voice: 'Что сказать клиенту',
  more: 'Подробнее',
};
