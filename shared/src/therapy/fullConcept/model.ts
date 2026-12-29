// Форма и пределы документа — одно место для сервера (разбор PUT) и фронта
// (maxLength полей и размеры списков).
import { FC_NEEDS, FC_QUALITIES, FC_SPHERES } from './ids';
import {
  byKeys,
  int,
  list,
  obj,
  parseShape,
  ShapeError,
  text,
  type Shape,
} from './shape';
import type { FcChapterKey, FullConceptDoc } from './types';

export const FC_SHORT = 200;
export const FC_MID = 1000;
export const FC_LONG = 3000;
export const FC_MAX = {
  tags: 12,
  ids: 12,
  problems: 8,
  main: 6,
  childEpisodes: 6,
  critics: 4,
  copings: 3,
  cycles: 6,
  goals: 8,
  supervisions: 10, // десять полных супервизий помещаются в одно тело запроса
} as const;

const short = text(FC_SHORT);
const mid = text(FC_MID);
const long = text(FC_LONG);
const key = text(64);
const keys = list(key, FC_MAX.ids);
const tags = list(key, FC_MAX.tags);
const rating = obj({ score: int(0, 5), note: mid, improve: mid });

export const FC_SHAPE: Record<FcChapterKey, Shape> = {
  person: obj({
    age: short,
    features: mid,
    family: mid,
    work: short,
    education: short,
    surroundings: mid,
    reasonFirst: long,
    reasonNow: long,
    impressionFirst: tags,
    impressionNow: tags,
    impressionNote: mid,
    diagnosis: mid,
  }),
  life: obj({
    spheres: byKeys(FC_SPHERES, obj({ score: int(0, 6), note: mid })),
    problems: list(obj({ id: key, text: mid }), FC_MAX.problems),
  }),
  roots: obj({
    childhood: long,
    needs: byKeys(
      FC_NEEDS,
      obj({ score: int(-1, 5), why: mid, schemaIds: keys }),
    ),
    temperament: tags,
    temperamentNote: mid,
    culture: mid,
  }),
  schemas: obj({
    main: list(obj({ schemaId: key, experience: mid }), FC_MAX.main),
  }),
  modes: obj({
    happy: obj({ spontaneity: mid, play: mid, creativity: mid }),
    healthy: byKeys(FC_QUALITIES, obj({ level: int(0, 3), note: mid })),
    child: list(
      obj({
        id: key,
        modeId: key,
        schemaIds: keys,
        trigger: mid,
        experience: mid,
        copingModeId: key,
      }),
      FC_MAX.childEpisodes,
    ),
    critics: list(obj({ modeId: key, message: mid }), FC_MAX.critics),
    copings: list(
      obj({
        modeId: key,
        schemaIds: keys,
        situation: mid,
        behavior: mid,
        protects: mid,
        value: mid,
        cost: mid,
      }),
      FC_MAX.copings,
    ),
  }),
  cycles: obj({
    items: list(
      obj({
        id: key,
        event: mid,
        childModeIds: keys,
        criticModeIds: keys,
        copingModeIds: keys,
        sequence: mid,
        effect: mid,
        schemaId: key,
        why: mid,
      }),
      FC_MAX.cycles,
    ),
  }),
  relation: obj({
    helpful: mid,
    difficult: mid,
    mySchemaIds: keys,
    myModeIds: keys,
    alliance: rating,
    bond: rating,
    other: mid,
  }),
  goals: obj({
    items: list(
      obj({
        id: key,
        title: short,
        schemaIds: keys,
        modeIds: keys,
        behavior: mid,
        interventions: mid,
        progress: mid,
      }),
      FC_MAX.goals,
    ),
    comment: long,
  }),
  work: obj({
    problem: long,
    behavior: long,
    resultSelf: mid,
    resultOthers: mid,
    clientDid: mid,
    clientCan: mid,
    plan: long,
    doneCognitive: mid,
    doneExperiential: mid,
    doneBehavioral: mid,
    doneRelationship: mid,
    doneOther: mid,
    hard: long,
  }),
  supervision: obj({
    items: list(
      obj({
        id: key,
        date: key,
        request: mid,
        reframed: mid,
        solution: mid,
        advice: long,
        actions: long,
      }),
      FC_MAX.supervisions,
    ),
  }),
};

export const FC_CHAPTERS = Object.keys(FC_SHAPE) as FcChapterKey[];

/** Разбор присланных глав (PUT). null — тело не по форме, поле — в ошибке. */
export function parseFullConceptPatch(
  value: unknown,
): { ok: true; patch: FullConceptDoc } | { ok: false; path: string } {
  try {
    return {
      ok: true,
      patch: parseShape(obj(FC_SHAPE), value, 'patch') as FullConceptDoc,
    };
  } catch (e) {
    if (e instanceof ShapeError) return { ok: false, path: e.path };
    throw e;
  }
}

/** Прочитанное из базы: значения не перепроверяются — проверены на записи,
 *  а сжатый позже предел не должен прятать уже записанное. */
export function readFullConcept(value: unknown): FullConceptDoc {
  const out: Record<string, unknown> = {};
  if (!value || typeof value !== 'object') return out;
  for (const chapter of FC_CHAPTERS) {
    const source = (value as Record<string, unknown>)[chapter];
    if (source && typeof source === 'object') out[chapter] = source;
  }
  return out;
}
