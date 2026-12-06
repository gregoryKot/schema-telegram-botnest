import type { ConcernGuide } from '../concerns/types';
import { PLAN_RUBRIC_LABEL } from '../../../therapy/plan/planItem';
import type { Titles } from './addressTitles';
import { DIVERGENCE_TITLE, RELATED_GROUP_TITLE } from './addressSlots';

export const CONCERN_TITLES: Titles<ConcernGuide, 'divergences'> = {
  goal: 'Цель',
  essence: 'Суть',
  criteria: 'Критерии',
  origins: 'Откуда берётся',
  comorbidity: 'Спутники и что лечить первым',
  differential: 'С чем путают',
  bodyImage: 'Образ тела и стыд',
  modeIds: RELATED_GROUP_TITLE.mode,
  modeModel: 'Режимная модель',
  schemaIds: RELATED_GROUP_TITLE.schema,
  inSession: 'В кабинете',
  course: 'Курс терапии',
  crisis: 'Кризис',
  relationship: 'Терапевтические отношения',
  psychoeducation: 'Психообразование',
  formats: 'Форматы',
  divergences: DIVERGENCE_TITLE,
  evidence: 'Исследования',
  techniques: PLAN_RUBRIC_LABEL.session,
  stuck: 'Где застревают',
  voice: 'Что сказать клиенту',
  more: 'Подробнее',
};
