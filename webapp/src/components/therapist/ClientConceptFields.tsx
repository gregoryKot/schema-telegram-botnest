import '../../styles/therapist-concept.css';
import { LimitedTextarea } from '../../../../shared/src/components/LimitedTextarea';
import { CONCEPT_FIELD_TEXT_MAX } from '../../../../shared/src/limits/textLimits';
import type { ConceptTextField } from '../../../../shared/src/therapy/clientSheetHelpers';
import { CONCEPT_FIELDS } from './clientSheetHelpers';
import type { ClientDetail } from './clientSheetTypes';
import { ConceptConcernCard } from './concept/ConceptConcernCard';
import { ConceptLegacyNotes } from './concept/ConceptLegacyNotes';
import { ConceptModeCard } from './concept/ConceptModeCard';
import type { RecordFocus } from './concept/ConceptRecordRows';
import { ConceptSchemaCard } from './concept/ConceptSchemaCard';
import { ConceptSectionShell, type FieldProps } from './concept/ConceptSectionShell';
import type { ConceptValues } from './concept/conceptSections';

// Вид «Поля» вкладки концептуализации: запрос и актуальные проблемы → схемы → режимы → цели, затем прежние разделы
// (ConceptLegacyNotes, только с текстом). Сохранение прежнее: patchConcept → автосохранение.

// Единственное поле ввода концептуализации — его берут разделы текста и заметки прежнего вида.
// Предел — тот же, что `@MaxLength` сервера (инцидент 2026-10-26: без него
// длинный текст молча не сохранялся и держал остальные поля).
export function ConceptArea({ value, onChange, placeholder, rows = 4, className = 'ds-textarea' }: FieldProps & { rows?: number; className?: string }) {
  return (
    <LimitedTextarea max={CONCEPT_FIELD_TEXT_MAX} className={className} rows={rows} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
  );
}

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
