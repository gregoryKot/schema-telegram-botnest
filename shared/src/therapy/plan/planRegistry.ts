// Реестр «В план»: вид записи → поле → рубрика плана, выбор терапевта или «не совет» (webapp: guide/guidePlan.ts → seedFor).
// Поле без строки не соберётся (tsc) и краснит planRegistry.test.ts. Импорт — только типы.
import type { GuideArticleKind } from '../../schemaTherapy/guide/address/addressFormat';
import type { ConcernGuide } from '../../schemaTherapy/guide/concerns/types';
import type { NeedGuide } from '../../schemaTherapy/guide/needTypes';
import type { PhaseGuide } from '../../schemaTherapy/guide/phases/types';
import type {
  ModeGuide,
  PracticeGroupId,
  PracticeNote,
  SchemaGuide,
  TechniqueGuide,
} from '../../schemaTherapy/guide/types';
import type { PlanRubric } from './planItem';

/** Куда поле записи ложится в плане. */
export type PlanFieldRule =
  | { rubric: PlanRubric }
  /** Рубрику выбирает терапевт; подсказка — guessPlanRubric по тексту. */
  | { pick: true }
  /** Не совет: причина, по которой у поля нет «В план». */
  | { skip: string };

type Rules<T> = Record<keyof T, PlanFieldRule>;

const to = (rubric: PlanRubric): PlanFieldRule => ({ rubric });
const PICK: PlanFieldRule = { pick: true };
const skip = (why: string): PlanFieldRule => ({ skip: why });

const ID = skip('служебное: id, группа, название');
const ABOUT = skip('описание: что это и как устроено');
const AIM = skip('цель работы — ориентир, а не шаг');
const LINKS = skip('ссылки на другие записи: «В план» — на их листах');
const SOURCES = skip('источники');
const VOICE = skip('примеры фраз и дополнения к разделам');
const STUCK = skip('разбор тупика — не шаг плана');
const MORE_TECH = skip('дополнительные техники: «В план» — на листе техники');

const mode: Rules<ModeGuide> = {
  modeId: ID,
  goal: AIM,
  what: ABOUT,
  relationship: to('relationship'),
  cognitive: to('cognitive'),
  experiential: to('experiential'),
  behavioral: to('behavioral'),
  techniques: to('session'),
  moreTechniques: MORE_TECH,
  divergenceIds: LINKS,
  betweenSessions: to('between'),
  stuck: STUCK,
  sources: SOURCES,
  voice: VOICE,
  more: VOICE,
};

const schema: Rules<SchemaGuide> = {
  schemaId: ID,
  goal: AIM,
  essence: ABOUT,
  need: ABOUT,
  coping: ABOUT,
  modeIds: LINKS,
  inSession: skip('как схема проявляется на сессии — наблюдение'),
  reparenting: skip('позиция терапевта: шаги — в «Что делать»'),
  interventions: PICK,
  techniques: to('session'),
  moreTechniques: MORE_TECH,
  betweenSessions: to('between'),
  stuck: STUCK,
  sources: SOURCES,
  voice: VOICE,
  more: VOICE,
};

const technique: Rules<TechniqueGuide> = {
  id: ID,
  group: ID,
  name: ID,
  /** Один пункт — название техники; адрес — раздел с сутью техники (webapp: techniqueDraft). */
  summary: to('session'),
  when: skip('показания — условие, а не шаг'),
  approach: ABOUT,
  pairsWith: LINKS,
  steps: skip('шаги проведения: в план идёт техника целиком'),
  cautions: skip('предостережения'),
  evidence: skip('доказательная база'),
  divergenceIds: LINKS,
  sources: SOURCES,
  voice: VOICE,
  more: VOICE,
};

const concern: Rules<ConcernGuide> = {
  id: ID,
  name: ID,
  goal: AIM,
  essence: ABOUT,
  criteria: skip('критерии — диагностика'),
  origins: ABOUT,
  comorbidity: skip('сопутствующее — диагностика'),
  differential: skip('от чего отличать — диагностика'),
  bodyImage: skip('образ тела — диагностика и теория'),
  modeIds: LINKS,
  modeModel: ABOUT,
  schemaIds: LINKS,
  inSession: to('session'),
  course: to('session'),
  crisis: to('safety'),
  relationship: to('relationship'),
  psychoeducation: to('cognitive'),
  formats: skip('формат терапии — рамка, а не пункт работы'),
  evidence: skip('доказательная база'),
  techniques: to('session'),
  divergenceIds: LINKS,
  stuck: STUCK,
  sources: SOURCES,
  voice: VOICE,
  more: VOICE,
};

const need: Rules<NeedGuide> = {
  id: ID,
  subtitle: ID,
  essence: ABOUT,
  frustration: ABOUT,
  schemas: LINKS,
  care: PICK,
  sources: SOURCES,
};

const phase: Rules<PhaseGuide> = {
  id: ID,
  group: ID,
  name: ID,
  goal: AIM,
  essence: ABOUT,
  timing: skip('сроки этапа'),
  tasks: to('session'),
  points: skip('пояснения к сквозной теме — описание; её действия — в tasks'),
  stages: skip('шаги внутри этапа — описание хода'),
  stance: skip('позиция терапевта — описание'),
  modeIds: LINKS,
  techniques: to('session'),
  noteIds: LINKS,
  transition: skip('признаки перехода — критерии'),
  mistakes: skip('ошибки — предостережения'),
  caveats: skip('оговорки'),
  variants: skip('варианты хода — описание'),
  stuck: STUCK,
  sources: SOURCES,
  voice: VOICE,
  more: VOICE,
};

const note: Rules<PracticeNote> = {
  id: ID,
  group: ID,
  title: ID,
  summary: ABOUT,
  points: PICK,
  modeIds: LINKS,
  schemaIds: LINKS,
  techniques: LINKS,
  concernIds: LINKS,
  divergenceIds: LINKS,
  sources: SOURCES,
  voice: VOICE,
  more: VOICE,
};

/** Вид записи → правило каждого её поля. */
export const PLAN_REGISTRY: Record<
  GuideArticleKind,
  Readonly<Record<string, PlanFieldRule>>
> = { mode, schema, technique, concern, need, phase, note };

/** Группы «Для терапевта» без «В план»: причина; null — пункты группы идут в план. */
export const PRACTICE_GROUP_SKIP: Record<PracticeGroupId, string | null> = {
  start: null,
  stuck: null,
  hard: null,
  method: null,
  therapist: 'о самом терапевте (свои схемы, самопрактика) — не про клиента',
};

/** Правило поля записи; undefined — поля в реестре нет. `group` — группа записи «Для терапевта». */
export function planFieldRule(
  kind: GuideArticleKind,
  field: string,
  group?: PracticeGroupId,
): PlanFieldRule | undefined {
  const why = kind === 'note' && group ? PRACTICE_GROUP_SKIP[group] : null;
  if (why) return { skip: why };
  return Object.hasOwn(PLAN_REGISTRY[kind], field)
    ? PLAN_REGISTRY[kind][field]
    : undefined;
}

/** Поля вида, у которых есть «В план». */
export const planFields = (kind: GuideArticleKind): string[] =>
  Object.entries(PLAN_REGISTRY[kind])
    .filter(([, rule]) => !('skip' in rule))
    .map(([field]) => field);
