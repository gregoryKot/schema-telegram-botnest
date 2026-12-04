import type {
  ModeGuide,
  PracticeNote,
  SchemaCoping,
  SchemaGuide,
  TechniqueGuide,
} from '../types';
import {
  GUIDE_CHANNELS,
  PLAN_RUBRIC_LABEL,
  channelLabel,
  type GuideChannel,
} from '../../../therapy/plan/planItem';
import type { GuideArticleKind } from './addressFormat';
import { CONCERN_TITLES } from './addressTitlesConcern';
import { PHASE_TITLES } from './addressTitlesPhase';
import { NEED_TITLES } from './addressTitlesNeed';
import * as S from './addressSlots';

/** Заголовок свёрнутого блока дополнительных техник на листах режима и схемы. */
export const MORE_TECHNIQUES_TITLE = 'Ещё техники';

// Заголовки — как на листах справочника (therapist/guide/*Sheet.tsx); у каждого поля статьи, кроме служебных, он обязан быть (красный tsc).
const META = [
  'schemaId',
  'modeId',
  'id',
  'name',
  'title',
  'sources',
  'approach',
  'group',
  'reparenting',
  'subtitle',
  'divergenceIds',
] as const;
type Meta = (typeof META)[number];
export type Titles<A, Extra extends string = never> = Record<
  Exclude<keyof A, Meta> | Extra,
  string
>;

/** Служебные поля статьи (id, название, источники, группа) — не разделы; `reparenting` входит в «Что сказать клиенту». */
export const META_FIELDS: ReadonlySet<string> = new Set<string>(META);

const COMMON = {
  voice: S.SAY_TITLE,
  more: 'Подробнее',
  stuck: S.STUCK_TITLE,
  techniques: PLAN_RUBRIC_LABEL.session,
  moreTechniques: MORE_TECHNIQUES_TITLE,
  betweenSessions: S.BETWEEN_TITLE,
};

export const COPING_TITLES: Record<keyof SchemaCoping, string> = {
  surrender: 'Капитуляция',
  avoidance: 'Избегание',
  overcompensation: 'Гиперкомпенсация',
};

const SCHEMA_TITLES: Titles<
  SchemaGuide,
  'domainNote' | `coping.${keyof SchemaCoping}`
> = {
  ...COMMON,
  essence: 'Суть',
  goal: 'Цель',
  need: 'Потребность',
  inSession: 'В кабинете',
  interventions: S.DO_TITLE,
  coping: 'Копинг',
  'coping.surrender': COPING_TITLES.surrender,
  'coping.avoidance': COPING_TITLES.avoidance,
  'coping.overcompensation': COPING_TITLES.overcompensation,
  modeIds: S.RELATED_GROUP_TITLE.mode,
  domainNote: 'Общее для домена',
};

const MODE_TITLES: Titles<ModeGuide, 'schemas' | 'divergences'> = {
  ...COMMON,
  ...(Object.fromEntries(
    GUIDE_CHANNELS.map((c) => [c.id, channelLabel(c)]),
  ) as Record<GuideChannel, string>),
  what: 'Что это',
  goal: 'Цель',
  schemas: S.RELATED_GROUP_TITLE.schema,
  divergences: S.DIVERGENCE_TITLE,
};

const TECHNIQUE_TITLES: Titles<TechniqueGuide, 'usages' | 'divergences'> = {
  voice: COMMON.voice,
  more: COMMON.more,
  summary: 'Суть',
  when: 'Когда',
  pairsWith: 'В схема-терапии',
  steps: 'Как проводить',
  cautions: 'Когда не делать',
  evidence: S.EVIDENCE_TITLE,
  usages: S.RELATED_TITLE,
  divergences: S.DIVERGENCE_TITLE,
};

const NOTE_TITLES: Titles<PracticeNote, 'divergences'> = {
  voice: COMMON.voice,
  more: COMMON.more,
  summary: 'Суть',
  points: S.DO_TITLE,
  divergences: S.DIVERGENCE_TITLE,
  // Связи заметки на листе не показаны (адресов нет), заголовки нужны типу Titles.
  modeIds: S.RELATED_GROUP_TITLE.mode,
  schemaIds: S.RELATED_GROUP_TITLE.schema,
  techniques: S.RELATED_GROUP_TITLE.technique,
  concernIds: S.RELATED_GROUP_TITLE.concern,
};

/** Вид статьи → путь раздела → заголовок. */
export const SECTION_TITLES: Record<
  GuideArticleKind,
  Readonly<Record<string, string>>
> = {
  schema: SCHEMA_TITLES,
  mode: MODE_TITLES,
  technique: TECHNIQUE_TITLES,
  note: NOTE_TITLES,
  concern: CONCERN_TITLES,
  phase: PHASE_TITLES,
  need: NEED_TITLES,
};
