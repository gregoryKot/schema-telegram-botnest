import { EATING_SIMPSON_CHILD_COPING } from './eatingModesSimpson';
import type { SimpsonModeAdd } from './eatingModesSimpson';
import { EATING_SIMPSON_OVERCOMP } from './eatingModesSimpsonOc';
import { EATING_SIMPSON_B } from './eatingModesSimpsonB';
import { EATING_SIMPSON_V } from './eatingModesSimpsonV';
import { EATING_SIMPSON_G } from './eatingModesSimpsonG';
import { EATING_SIMPSON_D } from './eatingModesSimpsonD';
import { EATING_SIMPSON_J } from './eatingModesSimpsonJ';
import { EATING_SIMPSON_I } from './eatingModesSimpsonI';
import { EATING_SIMPSON_K } from './eatingModesSimpsonK';
import { EATING_SIMPSON_L } from './eatingModesSimpsonL';

/** Все дополнения режимов из Симпсон: записи одного режима из разных пачек склеиваются. */
export const EATING_SIMPSON_ALL: Record<string, SimpsonModeAdd> = {};
for (const part of [
  EATING_SIMPSON_CHILD_COPING,
  EATING_SIMPSON_OVERCOMP,
  EATING_SIMPSON_B,
  EATING_SIMPSON_V,
  EATING_SIMPSON_G,
  EATING_SIMPSON_D,
  EATING_SIMPSON_J,
  EATING_SIMPSON_I,
  EATING_SIMPSON_K,
  EATING_SIMPSON_L,
])
  for (const [id, add] of Object.entries(part)) {
    const prev = EATING_SIMPSON_ALL[id];
    EATING_SIMPSON_ALL[id] = prev
      ? {
          more: [...prev.more, ...add.more],
          moreTechniques: [
            ...(prev.moreTechniques ?? []),
            ...(add.moreTechniques ?? []),
          ],
        }
      : add;
  }
