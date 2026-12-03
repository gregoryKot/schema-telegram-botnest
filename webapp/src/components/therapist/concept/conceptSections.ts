import type { ConceptTextField } from '../../../../../shared/src/therapy/clientSheetHelpers';

// Текстовые поля концептуализации: два живых раздела вида «Поля» и пять прежних. Пять прежних — «Заметки прежнего вида»:
// видны, только если в поле уже есть текст (поля модели те же, сервер, экспорт и «Мой концепт» клиента их читают).
export const LEGACY_SECTIONS: ConceptTextField[] = ['earlyExperience', 'unmetNeeds', 'triggers', 'copingStyles', 'modeTransitions'];

export type ConceptValues = Partial<Record<ConceptTextField, string | null | undefined>>;

/** Прежние поля с текстом (непустой после trim), в порядке LEGACY_SECTIONS. */
export function legacyWithText(values: ConceptValues): ConceptTextField[] {
  return LEGACY_SECTIONS.filter((k) => !!values[k]?.trim());
}
