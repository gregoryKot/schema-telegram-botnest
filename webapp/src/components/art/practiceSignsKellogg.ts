// Знаки «Для терапевта» по Келлоггу: ремесло стульев — диалог со схемой; позиция терапевта — сфера резонанса
// (терапевт слышит и чувство, и мысль); роли и расстановка — доска расстановки; дозирование — жонглирование.
import type { GuideSign } from './guideSignsModel';

export const KELLOGG_PRACTICE_NOTE_SIGN: Record<string, GuideSign> = {
  chairwork_as_craft: 'talk_schema',
  chairwork_therapist_stance: 'resonance_sphere',
  chairwork_therapist_roles: 'family_board',
  chairwork_dose: 'juggling_balls',
  multiplicity_of_self: 'paper_masks',
  introjection_chairs: 'talk_screen',
  paradoxical_change_chairs: 'defusion',
  difficult_relationship_chairwork: 'couple_chairs',
  therapist_self_support: 'unsaid_chairs',
};
