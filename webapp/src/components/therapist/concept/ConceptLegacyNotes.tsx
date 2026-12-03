import { useState } from 'react';
import { Disclosure, DS_FOLD } from '../../../../../shared/src/components/Disclosure';
import { CONCEPT_FIELD_TEXT_MAX } from '../../../../../shared/src/limits/textLimits';
import type { ConceptTextField } from '../../../../../shared/src/therapy/clientSheetHelpers';
import { CONCEPT_FIELDS } from '../clientSheetHelpers';
import type { ClientDetail } from '../clientSheetTypes';
import { ConceptArea } from '../ClientConceptFields';
import { legacyWithText, type ConceptValues } from './conceptSections';

// «Заметки прежнего вида»: пять прежних разделов, одним свёрнутым блоком в конце; рисуются только те, где есть текст.
// Раздел, который очистили, остаётся до ухода с вкладки — иначе поле исчезло бы из-под курсора.
export function ConceptLegacyNotes({ detail }: { detail: ClientDetail }) {
  const values = detail.localConcept as ConceptValues;
  const [shown, setShown] = useState<ConceptTextField[]>([]);
  const fresh = legacyWithText(values).filter((k) => !shown.includes(k));
  if (fresh.length > 0) setShown([...shown, ...fresh]);
  const keys = [...shown, ...fresh];
  if (keys.length === 0) return null;
  return (
    <Disclosure classes={DS_FOLD} className="tcp-fold" title="Заметки прежнего вида">
      <div className="tcp-stack">
        {CONCEPT_FIELDS.filter((f) => keys.includes(f.key)).map((f) => (
          <label key={f.key} className="tcp-legacy">
            <span className="ds-label">{f.label}</span>
            <ConceptArea
              value={values[f.key] ?? ''}
              placeholder={f.placeholder}
              rows={4}
              onChange={(v) => detail.patchConcept({ [f.key]: v.slice(0, CONCEPT_FIELD_TEXT_MAX) })}
            />
          </label>
        ))}
      </div>
    </Disclosure>
  );
}
