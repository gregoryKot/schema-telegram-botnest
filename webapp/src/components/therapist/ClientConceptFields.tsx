import '../../styles/therapist-concept.css';
import { CONCEPT_FIELD_TEXT_MAX } from '../../../../shared/src/limits/textLimits';
import type { ConceptTextField } from '../../../../shared/src/therapy/clientSheetHelpers';
import { CONCEPT_FIELDS } from './clientSheetHelpers';
import type { ClientDetail } from './clientSheetTypes';
import { ConceptArea } from './concept/ConceptArea';
import { ConceptConcernCard } from './concept/ConceptConcernCard';
import { ConceptLegacyNotes } from './concept/ConceptLegacyNotes';
import { ConceptModeCard } from './concept/ConceptModeCard';
import type { RecordFocus } from './concept/ConceptRecordRows';
import { ConceptSchemaCard } from './concept/ConceptSchemaCard';
import { ConceptSectionShell } from './concept/ConceptSectionShell';
import type { ConceptValues } from './concept/conceptSections';

// Вид «Поля» вкладки концептуализации: запрос и актуальные проблемы → схемы → режимы → цели, затем прежние разделы
// (ConceptLegacyNotes, только с текстом). Сохранение прежнее: patchConcept → автосохранение.

function TextSection({ detail, field }: { detail: ClientDetail; field: ConceptTextField }) {
  const m = CONCEPT_FIELDS.find((f) => f.key === field);
  const value = (detail.localConcept as ConceptValues)[field] ?? '';
  return (
    <ConceptSectionShell title={m?.label ?? field}>
      <ConceptArea
        value={value}
        placeholder={m?.placeholder ?? ''}
        onChange={(v) => detail.patchConcept({ [field]: v.slice(0, CONCEPT_FIELD_TEXT_MAX) })}
      />
    </ConceptSectionShell>
  );
}

export function ClientConceptFields({ detail, focus }: { detail: ClientDetail; focus?: RecordFocus | null }) {
  return (
    <div className="tcp-fields">
      <ConceptConcernCard detail={detail} />
      <TextSection detail={detail} field="currentProblems" />
      <ConceptSchemaCard detail={detail} focus={focus} />
      <ConceptModeCard detail={detail} focus={focus} />
      <TextSection detail={detail} field="goals" />
      <ConceptLegacyNotes detail={detail} />
    </div>
  );
}
