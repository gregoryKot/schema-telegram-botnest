// Один документ для вопросов из двух мест хранения: поля вкладки уходят её автосохранением,
// остальное — записью FullConcept. Состояние записи — общее: ошибка любой видна.
import type { UserId } from '../../../../api';
import { CONCEPT_FIELDS } from '../../../../../../shared/src/therapy/clientSheetHelpers';
import type { ClientDetail } from '../../clientSheetTypes';
import { clientConceptLinks } from '../../useClientConceptGraph';
import type { Doc, FcTabFields } from '../fcTypes';
import { useFullConcept, type FcSaveState } from '../useFullConcept';

export function tabFields(detail: ClientDetail): FcTabFields {
  const concept = { ...detail.concept, ...detail.localConcept };
  return {
    ...Object.fromEntries(CONCEPT_FIELDS.map((f) => [f.key, concept[f.key] ?? ''])),
    schemaIds: detail.activeSchemaIds,
    modeIds: detail.activeModeIds,
    modeLinks: clientConceptLinks(detail).source.modeLinks,
  };
}

/** Что изменилось во вкладке: только эти поля уходят в её сохранение. */
export function changedTab(before: FcTabFields, after: FcTabFields | undefined): FcTabFields {
  return Object.fromEntries(Object.entries(after ?? {}).filter(([k, v]) => v !== before[k as keyof FcTabFields]));
}

const ORDER: FcSaveState[] = ['error', 'saving', 'pending', 'saved'];
export const joinSaveState = (a: FcSaveState, b: FcSaveState): FcSaveState => ORDER.find((s) => a === s || b === s) ?? 'idle';

export function useFormDoc(detail: ClientDetail, clientId: UserId) {
  const full = useFullConcept(clientId);
  const tab = tabFields(detail);
  function change({ tab: next, ...rest }: Doc) {
    const patch = changedTab(tab, next);
    if (Object.keys(patch).length) detail.patchConcept(patch);
    const own = full.doc as Record<string, unknown>;
    if (Object.entries(rest).some(([k, v]) => v !== own[k])) full.change(rest);
  }
  return {
    full, doc: { ...full.doc, tab } as Doc, change,
    saveState: joinSaveState(full.saveState, detail.saveStatus),
    retry: () => {
      if (full.saveState === 'error') full.retrySave();
      if (detail.saveStatus === 'error') detail.retrySave();
    },
  };
}
