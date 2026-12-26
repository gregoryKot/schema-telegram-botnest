// Документ «Полной концептуализации»: восемь глав. Все поля необязательные —
// заполняют с любого места и в любом порядке. Форма и пределы — model.ts.
import type { FcNeedId, FcQualityId, FcSphereId } from './ids';

export interface FcPerson {
  age?: string;
  family?: string;
  work?: string;
  education?: string;
  surroundings?: string;
  reasonFirst?: string;
  reasonNow?: string;
  impressionFirst?: string[];
  impressionNow?: string[];
  impressionNote?: string;
  diagnosis?: string;
}

/** score 1–6; 0 — не оценено. */
export interface FcSphere {
  score?: number;
  note?: string;
}
export interface FcProblem {
  id: string;
  text?: string;
}
export interface FcLife {
  spheres?: Partial<Record<FcSphereId, FcSphere>>;
  problems?: FcProblem[];
}

/** score 0–5; -1 — мало данных. Нет поля — не оценено. */
export interface FcNeed {
  score?: number;
  why?: string;
  schemaIds?: string[];
}
export interface FcRoots {
  childhood?: string;
  needs?: Partial<Record<FcNeedId, FcNeed>>;
  temperament?: string[];
  temperamentNote?: string;
  culture?: string;
}

export interface FcMainSchema {
  schemaId: string;
  experience?: string;
}
export interface FcSchemas {
  main?: FcMainSchema[];
}

export interface FcHappyChild {
  spontaneity?: string;
  play?: string;
  creativity?: string;
}
/** level 1 — слабо, 2 — местами, 3 — опора; 0 — не оценено. */
export interface FcQuality {
  level?: number;
  note?: string;
}
export interface FcChildEpisode {
  id: string;
  modeId?: string;
  schemaIds?: string[];
  trigger?: string;
  experience?: string;
  copingModeId?: string;
}
export interface FcCritic {
  modeId: string;
  message?: string;
}
export interface FcCoping {
  modeId: string;
  schemaIds?: string[];
  situation?: string;
  behavior?: string;
  protects?: string;
  value?: string;
  cost?: string;
}
export interface FcModes {
  happy?: FcHappyChild;
  healthy?: Partial<Record<FcQualityId, FcQuality>>;
  child?: FcChildEpisode[];
  critics?: FcCritic[];
  copings?: FcCoping[];
}

/** Цепочка «событие → детский режим и Критик → копинг → чем кончилось». */
export interface FcCycle {
  id: string;
  event?: string;
  childModeIds?: string[];
  criticModeIds?: string[];
  copingModeIds?: string[];
  sequence?: string;
  effect?: string;
  schemaId?: string;
  why?: string;
}
export interface FcCycles {
  items?: FcCycle[];
}

/** score 1–5; 0 — не оценено. */
export interface FcRating {
  score?: number;
  note?: string;
  improve?: string;
}
export interface FcRelation {
  helpful?: string;
  difficult?: string;
  mySchemaIds?: string[];
  myModeIds?: string[];
  alliance?: FcRating;
  bond?: FcRating;
  other?: string;
}

export interface FcGoal {
  id: string;
  title?: string;
  schemaIds?: string[];
  modeIds?: string[];
  behavior?: string;
  interventions?: string;
  progress?: string;
}
export interface FcGoals {
  items?: FcGoal[];
  comment?: string;
}

export interface FullConceptDoc {
  person?: FcPerson;
  life?: FcLife;
  roots?: FcRoots;
  schemas?: FcSchemas;
  modes?: FcModes;
  cycles?: FcCycles;
  relation?: FcRelation;
  goals?: FcGoals;
}
export type FcChapterKey = keyof FullConceptDoc;
