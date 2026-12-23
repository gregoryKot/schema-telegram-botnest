import { LimitedTextarea } from '../../../../../shared/src/components/LimitedTextarea';
import { CONCEPT_FIELD_TEXT_MAX } from '../../../../../shared/src/limits/textLimits';

interface FieldProps { value: string; onChange: (v: string) => void; placeholder: string }

// Единственное поле ввода концептуализации — его берут разделы текста и заметки прежнего вида.
// Предел — тот же, что `@MaxLength` сервера (инцидент 2026-10-26: без него
// длинный текст молча не сохранялся и держал остальные поля).
export function ConceptArea({ value, onChange, placeholder, rows = 4, className = 'ds-textarea' }: FieldProps & { rows?: number; className?: string }) {
  return (
    <LimitedTextarea max={CONCEPT_FIELD_TEXT_MAX} className={className} rows={rows} value={value} placeholder={placeholder} aria-label={placeholder} onChange={(e) => onChange(e.target.value)} />
  );
}
