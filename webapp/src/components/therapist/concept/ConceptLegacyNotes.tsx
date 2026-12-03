import { CONCEPT_FIELD_TEXT_MAX } from '../../../../../shared/src/limits/textLimits';
import type { ConceptTextField } from '../../../../../shared/src/therapy/clientSheetHelpers';
import { CONCEPT_FIELDS } from '../clientSheetHelpers';
import type { ClientDetail } from '../clientSheetTypes';
import { ConceptArea } from './ConceptArea';
import type { ConceptValues } from './conceptSections';

// Вкладка «Заметки»: прежние разделы (ранний опыт, потребности, триггеры, копинг, смена режимов), только с текстом.
export function ConceptLegacyNotes({ detail, keys }: { detail: ClientDetail; keys: ConceptTextField[] }) {
  const values = detail.localConcept as ConceptValues;
  return (
    <div className="tcp-notes">
      <p className="ds-sub">Разделы прежнего вида: новых таких записей нет, написанное правится здесь.</p>
      {CONCEPT_FIELDS.filter((f) => keys.includes(f.key)).map((f) => (
        <label key={f.key} className="gd-section tcp-legacy">
          <span className="ds-label gd-label">{f.label}</span>
          <ConceptArea
            value={values[f.key] ?? ''}
            placeholder={f.placeholder}
            rows={4}
            onChange={(v) => detail.patchConcept({ [f.key]: v.slice(0, CONCEPT_FIELD_TEXT_MAX) })}
          />
        </label>
      ))}
    </div>
  );
}
