// Знаки «Для терапевта» по книгам о парах: буря потребности, колонки жизни, разрыв и примирение, взгляд сверху, пропуск в предложении.
import type { GuideSign } from './guideSignsModel';

export const COUPLES_PRACTICE_NOTE_SIGN: Record<string, GuideSign> = {
  infant_modes: 'storm_need',
  couple_therapy_stages: 'life_columns',
  couple_session_setup: 'rupture_mend',
  couples_therapist_safety: 'threshold_bell',
  emotional_learning: 'sentence_gap',
};
