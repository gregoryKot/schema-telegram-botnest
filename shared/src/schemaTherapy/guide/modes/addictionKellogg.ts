import type { ModeGuide, ModeGuideBuilder } from '../types';
import { buildAngryChildGuides as angry } from './childAngry';
import { buildAvoidanceGuides as avoidance } from './arntzIntroMore';

/** Ссылка на «Диалог с веществом на стульях» из режимов, где зависимость живёт в тексте (Келлогг, гл. 8). */
const withSubstanceDialogue =
  (builder: ModeGuideBuilder, modeId: string): ModeGuideBuilder =>
  (tr) =>
    builder(tr).map((m): ModeGuide =>
      m.modeId !== modeId
        ? m
        : {
            ...m,
            moreTechniques: [
              ...(m.moreTechniques ?? []),
              'substance_relationship_chairwork',
            ],
          },
    );

export const buildAngryChildGuides = withSubstanceDialogue(
  angry,
  'impulsive_child',
);
export const buildAvoidanceGuides = withSubstanceDialogue(
  avoidance,
  'detached_self_soother',
);
