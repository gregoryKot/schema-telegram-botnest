// Рисунки хвоста знаков техник (ключи — TECHNIQUE_OWN_SIGN_KEYS_TAIL); часть TECHNIQUE_OWN_SIGN_ART_MORE.
import type { ReactElement } from 'react';
import type { TECHNIQUE_OWN_SIGN_KEYS_TAIL } from '../../../../shared/src/theme/techniqueSignKeysTail';
import type { ArtProps } from './paper';
import { PRACTICE_REDRAWN_ART } from './practiceSignsRedrawnArt';
import { AdultVoice } from './TechniqueSignsSimpsonJ';
import { GuardedImage, SolvePaths } from './TechniqueSignsOwnTail';
import { FirstMeeting, TwoChairs } from './TechniqueSignsPrep';

type TailSign = (typeof TECHNIQUE_OWN_SIGN_KEYS_TAIL)[number];
export const TECHNIQUE_OWN_SIGN_ART_TAIL: Record<TailSign, (p: ArtProps) => ReactElement> = {
  adult_voice: AdultVoice, solve_paths: SolvePaths, guarded_image: GuardedImage, first_meeting: FirstMeeting, two_chairs: TwoChairs,
  ...PRACTICE_REDRAWN_ART,
};
