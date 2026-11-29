import type { ConcernGuide } from '../concerns/types';
import { PLAN_RUBRIC_LABEL } from '../../../therapy/plan/planItem';
import type { Titles } from './addressTitles';
import { RELATED_GROUP_TITLE } from './addressSlots';

/** Заголовки разделов статьи «Запросы и расстройства» — как на листе (ConcernGuideSheet). */
export const CONCERN_TITLES: Titles<ConcernGuide> = {
  goal: 'Цель',
  essence: 'Суть',
  criteria: 'Критерии',
  origins: 'Откуда берётся',
  comorbidity: 'Спутники и что лечить первым',
  differential: 'С чем путают',
  modeIds: RELATED_GROUP_TITLE.mode,
  modeModel: 'Режимная модель',
  schemaIds: RELATED_GROUP_TITLE.schema,
  inSession: 'В кабинете',
  course: 'Курс терапии',
  crisis: 'Кризис',
  relationship: 'Терапевтические отношения',
  psychoeducation: 'Психообразование',
  formats: 'Форматы',
  evidence: 'Исследования',
  techniques: PLAN_RUBRIC_LABEL.session,
  stuck: 'Где застревают',
  voice: 'Что сказать клиенту',
  more: 'Подробнее',
};
