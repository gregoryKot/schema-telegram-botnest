import type { ModeGuideBuilder } from '../types';
import { buildVulnerableChildGuides } from './child';
import {
  buildAngryChildGuides,
  buildAvoidanceGuides,
} from './addictionKellogg';
import { buildCriticGuides } from './critic';
import { buildSurrenderGuides } from './arntzIntroMore';
import { buildOvercontrolGuides } from './overcontrol';
import { buildAttackGuides } from './attack';
import { buildHealthyGuides } from './healthy';
import { withBooks } from './simpsonModesWrap';
import { withSmi3Names } from './smi3SynonymsWrap';
/** Сборщики разделов режимов в порядке групп справочника. */
export const MODE_BUILDERS: ModeGuideBuilder[] = withSmi3Names(
  withBooks([
    buildVulnerableChildGuides,
    buildAngryChildGuides,
    buildCriticGuides,
    buildSurrenderGuides,
    buildAvoidanceGuides,
    buildOvercontrolGuides,
    buildAttackGuides,
    buildHealthyGuides,
  ]),
);
