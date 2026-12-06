import { useState } from 'react';
import type { ConceptTextField } from '../../../../../shared/src/therapy/clientSheetHelpers';

// Текстовые поля концептуализации: два живых раздела («Запрос и цели») и пять прежних. Пять прежних — вкладка «Заметки»:
// видны, только если в поле уже есть текст (поля модели те же, сервер, экспорт и «Мой концепт» клиента их читают).
export const LEGACY_SECTIONS: ConceptTextField[] = ['earlyExperience', 'unmetNeeds', 'triggers', 'copingStyles', 'modeTransitions'];
/** Прежние поля со своим разделом в «Бланке случая»: в «Заметки» не попадают. */
export const BLANK_FIELDS: ConceptTextField[] = ['earlyExperience', 'triggers', 'modeTransitions'];

export type ConceptValues = Partial<Record<ConceptTextField, string | null | undefined>>;

/** Прежние поля с текстом (непустой после trim), в порядке LEGACY_SECTIONS. */
export function legacyWithText(values: ConceptValues): ConceptTextField[] {
  return LEGACY_SECTIONS.filter((k) => !!values[k]?.trim());
}

/**
 * Прежние разделы с текстом — они и решают, есть ли вкладка «Заметки». Раздел, который очистили, остаётся до ухода
 * с вкладки концептуализации — иначе поле (и вкладка) исчезли бы из-под курсора.
 */
export function useLegacyKeys(values: ConceptValues): ConceptTextField[] {
  const [shown, setShown] = useState<ConceptTextField[]>([]);
  const fresh = legacyWithText(values).filter((k) => !shown.includes(k));
  if (fresh.length > 0) setShown([...shown, ...fresh]);
  return [...shown, ...fresh];
}
