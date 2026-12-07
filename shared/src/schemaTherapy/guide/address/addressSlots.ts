import type { GuideArticleKind } from './addressFormat';

// Порядок и названия смыслов листа справочника: листы ставят разделы по ней (сверка — guideSectionOrder.test.tsx); ключи адресов не меняются.
export const DO_TITLE = 'Что делать';
export const SAY_TITLE = 'Что сказать клиенту';
/** Речь самого режима или клиента (изнутри) — отдельный смысл от реплик терапевта; поля такого вида пока нет. */
export const SPEECH_TITLE = 'Как это звучит';
export const STUCK_TITLE = 'Где застревают';
import { DIVERGENCE_TITLE } from '../divergenceTypes';
export { DIVERGENCE_TITLE };
export const EVIDENCE_TITLE = 'Исследования';
/** И подпись вкладки, и заголовок раздела: на узком экране «Между сессиями» в ряд из четырёх вкладок не влезает. */
export const BETWEEN_TITLE = 'Задания';

/** Блок «Связано» — один на лист; группы всегда в этом порядке и под этими именами, пустая не рисуется. */
export const RELATED_TITLE = 'Связано';
export const RELATED_KINDS = [
  'mode',
  'schema',
  'concern',
  'technique',
  'note',
] as const;
export type RelatedKind = (typeof RELATED_KINDS)[number];
export const RELATED_GROUP_TITLE: Record<RelatedKind, string> = {
  mode: 'Режимы',
  schema: 'Схемы',
  concern: 'Запросы',
  technique: 'Техники',
  note: 'Для терапевта',
};
/** Сколько строк группы видно до «Показать все (N)». */
export const RELATED_VISIBLE = 5;

/** Смыслы по порядку листа: суть → цель → речь → что делать → что сказать → расхождение авторов → где застревают → связанные → «Подробнее». */
export const GUIDE_SLOTS = [
  'lede',
  'caution',
  'goal',
  'speech',
  'diagnosis',
  'say',
  'do',
  'divergence',
  'between',
  'stuck',
  'related',
  'evidence',
  'more',
  'sources',
] as const;
export type GuideSlot = (typeof GUIDE_SLOTS)[number];

/** У видов с вкладками «Что сказать клиенту» — первая на «На сессии» (у техники — перед шагами); у лент — после «Что делать». */
const SAY_AFTER_DO: ReadonlySet<GuideArticleKind> = new Set<GuideArticleKind>([
  'phase',
  'note',
  'need',
]);

const AFTER_DO = GUIDE_SLOTS.flatMap((s) =>
  s === 'say' ? [] : s === 'do' ? ['do', 'say'] : [s],
);

export const slotRank = (kind: GuideArticleKind, slot: GuideSlot): number =>
  (SAY_AFTER_DO.has(kind) ? AFTER_DO : GUIDE_SLOTS).indexOf(slot);

const FOUR_WAYS = {
  relationship: 'do',
  cognitive: 'do',
  experiential: 'do',
  behavioral: 'do',
} as const;

/** Вид статьи → путь поля → смысл. Раздел без записи здесь не должен быть на листе (сверка проверяет полноту по SECTION_TITLES). */
export const SECTION_SLOT: Record<
  GuideArticleKind,
  Readonly<Record<string, GuideSlot>>
> = {
  mode: {
    what: 'lede',
    goal: 'goal',
    schemas: 'related',
    voice: 'say',
    techniques: 'do',
    moreTechniques: 'do',
    ...FOUR_WAYS,
    divergences: 'divergence',
    betweenSessions: 'between',
    stuck: 'stuck',
    more: 'more',
  },
  schema: {
    essence: 'lede',
    goal: 'goal',
    need: 'goal',
    voice: 'say',
    techniques: 'do',
    moreTechniques: 'do',
    inSession: 'do',
    interventions: 'do',
    betweenSessions: 'between',
    stuck: 'stuck',
    modeIds: 'related',
    coping: 'more',
    'coping.surrender': 'more',
    'coping.avoidance': 'more',
    'coping.overcompensation': 'more',
    domainNote: 'more',
    more: 'more',
  },
  technique: {
    summary: 'lede',
    cautions: 'caution',
    when: 'goal',
    pairsWith: 'goal',
    usages: 'related',
    voice: 'say',
    steps: 'do',
    divergences: 'divergence',
    evidence: 'evidence',
    more: 'more',
  },
  note: {
    summary: 'lede',
    points: 'do',
    voice: 'say',
    divergences: 'divergence',
    more: 'more',
    modeIds: 'related',
    schemaIds: 'related',
    techniques: 'related',
    concernIds: 'related',
  },
  concern: {
    essence: 'lede',
    goal: 'goal',
    modeModel: 'goal',
    criteria: 'diagnosis',
    origins: 'diagnosis',
    comorbidity: 'diagnosis',
    differential: 'diagnosis',
    bodyImage: 'diagnosis',
    voice: 'say',
    techniques: 'do',
    inSession: 'do',
    relationship: 'do',
    crisis: 'do',
    psychoeducation: 'do',
    formats: 'do',
    course: 'do',
    divergences: 'divergence',
    stuck: 'stuck',
    modeIds: 'related',
    schemaIds: 'related',
    evidence: 'evidence',
    more: 'more',
  },
  phase: {
    essence: 'lede',
    goal: 'goal',
    timing: 'goal',
    points: 'goal',
    stages: 'goal',
    stance: 'goal',
    tasks: 'do',
    transition: 'do',
    voice: 'say',
    stuck: 'stuck',
    mistakes: 'stuck',
    caveats: 'stuck',
    variants: 'stuck',
    modeIds: 'related',
    techniques: 'related',
    noteIds: 'related',
    more: 'more',
  },
  need: {
    essence: 'lede',
    frustration: 'goal',
    care: 'do',
    schemas: 'related',
    domainNote: 'more',
  },
};

/** Заголовки вне полей статьи: «Что делать» режима (обёртка над четырьмя направлениями), блок «Связано», «Подробнее», «Источники». */
export const EXTRA_SLOT: Readonly<Record<string, GuideSlot>> = {
  [DO_TITLE]: 'do',
  [DIVERGENCE_TITLE]: 'divergence',
  [RELATED_TITLE]: 'related',
  ...Object.fromEntries(
    Object.values(RELATED_GROUP_TITLE).map((t) => [t, 'related' as const]),
  ),
  Подробнее: 'more',
  Источники: 'sources',
};
