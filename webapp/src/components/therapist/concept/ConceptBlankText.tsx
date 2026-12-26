import { useEffect, useRef, useState } from 'react';
import { CONCEPT_FIELD_TEXT_MAX } from '../../../../../shared/src/limits/textLimits';
import type { ConceptTextField } from '../../../../../shared/src/therapy/clientSheetHelpers';
import { CONCEPT_FIELDS } from '../clientSheetHelpers';
import type { ClientDetail } from '../clientSheetTypes';
import { ConceptArea } from './ConceptArea';
import { textLines } from './conceptBlankModel';
import type { ConceptValues } from './conceptSections';

// Текстовый раздел бланка: в покое — текст (`big` — крупным serif, иначе строками), тап раскрывает поле на месте, «Готово» сворачивает;
// пусто — тихий «+». Поле — то же, что и прежде: ConceptArea с пределом сервера.
export function ConceptBlankText({ detail, field, title, big = false, add, toLines = textLines, startOpen = false, onEditing }: {
  detail: ClientDetail; field: ConceptTextField; title: string; big?: boolean; add: string; toLines?: (text: string) => string[];
  /** Открыто из ряда пустых разделов: сразу поле. */
  startOpen?: boolean;
  /** Поле раскрыто или свёрнуто: пока раскрыто, раздел стоит на месте и пустым. */
  onEditing?: (open: boolean) => void;
}) {
  const [editing, setEditingState] = useState(startOpen);
  const setEditing = (open: boolean) => { setEditingState(open); onEditing?.(open); };
  // Нажатая кнопка ряда исчезла — курсор переходит в открывшееся поле.
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { if (startOpen) box.current?.querySelector('textarea')?.focus(); }, []); // eslint-disable-line react-hooks/exhaustive-deps -- фокус только при открытии из ряда
  const placeholder = CONCEPT_FIELDS.find((f) => f.key === field)?.placeholder ?? '';
  const value = (detail.localConcept as ConceptValues)[field] ?? '';
  if (editing) {
    return (
      <div className="tcp-blank-edit" ref={box}>
        <ConceptArea label={title} value={value} placeholder={placeholder} rows={big ? 3 : 4} onChange={(v) => detail.patchConcept({ [field]: v.slice(0, CONCEPT_FIELD_TEXT_MAX) })} />
        <button type="button" className="ds-btn ds-btn--secondary tcp-picker-done" onClick={() => setEditing(false)}>Готово</button>
      </div>
    );
  }
  const lines = toLines(value);
  if (lines.length === 0) {
    return <button type="button" className="ds-link tcp-add" aria-label={`Добавить: ${title}`} onClick={() => setEditing(true)}>{add}</button>;
  }
  return (
    <button type="button" className="tcp-blank-tap" aria-label={`Изменить: ${title}`} onClick={() => setEditing(true)}>
      {big
        ? <span className="tcp-blank-big">{lines.join('\n')}</span>
        : lines.map((l, i) => <span key={i} className="tcp-blank-line">{l}</span>)}
    </button>
  );
}
