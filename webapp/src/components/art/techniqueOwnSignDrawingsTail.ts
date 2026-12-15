// Рисунки хвоста знаков техник (ключи — TECHNIQUE_OWN_SIGN_KEYS_TAIL); часть TECHNIQUE_OWN_SIGN_ART_MORE.
import type { ReactElement } from 'react';
import type { TECHNIQUE_OWN_SIGN_KEYS_TAIL } from '../../../../shared/src/theme/techniqueSignKeysTail';
import type { ArtProps } from './paper';
import { PRACTICE_REDRAWN_ART } from './practiceSignsRedrawnArt';
import { AdultVoice } from './TechniqueSignsSimpsonJ';
import { GuardedImage, SolvePaths } from './TechniqueSignsOwnTail';

export const TECHNIQUE_OWN_SIGN_ART_TAIL: Record<
  (typeof TECHNIQUE_OWN_SIGN_KEYS_TAIL)[number],
  (p: ArtProps) => ReactElement
> = {
  adult_voice: AdultVoice, solve_paths: SolvePaths, guarded_image: GuardedImage,
  ...PRACTICE_REDRAWN_ART,
};
