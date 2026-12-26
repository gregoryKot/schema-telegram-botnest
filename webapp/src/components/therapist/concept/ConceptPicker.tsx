import { useEffect, useRef } from 'react';
import { ConceptModePicker } from '../../../../../shared/src/therapy/conceptGraph/ConceptModePicker';
import { ConceptSchemaPicker } from '../../../../../shared/src/therapy/conceptGraph/ConceptSchemaPicker';
import type { ClientDetail } from '../clientSheetTypes';
import type { RecordKind } from './conceptTabModel';

// Выбор из всех схем или режимов: раскрывается под разделом бланка, «Готово» сворачивает.
export function ConceptPicker({ kind, detail, onDone }: { kind: RecordKind; detail: ClientDetail; onDone: () => void }) {
  // Нажатая кнопка исчезла, а выбор может открыться ниже окна: ведём туда и курсор, и прокрутку.
  const box = useRef<HTMLElement>(null);
  useEffect(() => { box.current?.focus({ preventScroll: true }); box.current?.scrollIntoView?.({ block: 'nearest' }); }, []);
  return (
    <section ref={box} tabIndex={-1} className="tcp-picker" aria-label={kind === 'schema' ? 'Все схемы' : 'Все режимы'}>
      {kind === 'schema'
        ? <ConceptSchemaPicker activeIds={detail.activeSchemaIds} onToggle={detail.toggleSchemaId} />
        : <ConceptModePicker activeModeIds={detail.activeModeIds} onToggle={detail.toggleModeId} />}
      <button type="button" className="ds-btn ds-btn--secondary tcp-picker-done" onClick={onDone}>Готово</button>
    </section>
  );
}
