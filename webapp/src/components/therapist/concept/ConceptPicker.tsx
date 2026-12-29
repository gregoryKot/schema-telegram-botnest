import { useHistorySheet } from '../../../hooks/useHistorySheet';
import { BottomSheetShell } from '../../BottomSheetShell';
import type { ClientDetail } from '../clientSheetTypes';
import { ConceptPickerBody } from './ConceptPickerBody';
import type { RecordKind } from './conceptTabModel';

// Выбор из всех схем или режимов: общий нижний лист (на компьютере — окно), «Готово» всегда видно.
export function ConceptPicker({ kind, detail, onDone }: { kind: RecordKind; detail: ClientDetail; onDone: () => void }) {
  const goBack = useHistorySheet(onDone);
  const label = kind === 'schema' ? 'Все схемы' : 'Все режимы';
  return (
    <BottomSheetShell goBack={goBack} zIndex={300} label={label}>
      <section className="tcp-picker" aria-label={label}>
        <ConceptPickerBody kind={kind} detail={detail} />
        <div className="tcp-picker-foot"><button type="button" className="ds-btn ds-btn--secondary ds-btn--lg tcp-picker-done" onClick={goBack}>Готово</button></div>
      </section>
    </BottomSheetShell>
  );
}
