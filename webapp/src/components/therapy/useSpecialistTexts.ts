import { useTr } from '../../utils/addressForm';
import { buildSpecialistTexts } from '../../../../shared/src/therapy/bridge/specialistTexts';

/** Тексты входа «Специалист» в выбранной форме обращения. */
export function useSpecialistTexts() {
  return buildSpecialistTexts(useTr());
}
