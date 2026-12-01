import type {
  ReissTechniqueId,
  StevensReissTechniqueId,
} from '../../../../shared/src/schemaTherapy/guide/techniqueIdsReiss';
import type { GuideSign } from './guideSignsModel';
import { STEVENS_TECHNIQUE_SIGN } from './stevensTechniqueSign';

export const REISS_TECHNIQUE_SIGN: Record<ReissTechniqueId, GuideSign> = {
  boundary_walk_demo: 'edge_line',
  detached_paper_masks: 'paper_masks',
  double_asking: 'double_ask',
};

/** Хвост цепочки: Стивенс–Рёдигер и Райс–Фогель. */
export const STEVENS_REISS_TECHNIQUE_SIGN: Record<
  StevensReissTechniqueId,
  GuideSign
> = { ...STEVENS_TECHNIQUE_SIGN, ...REISS_TECHNIQUE_SIGN };
