import { ConceptModePicker } from '../../../../../shared/src/therapy/conceptGraph/ConceptModePicker';
import { ConceptSchemaPicker } from '../../../../../shared/src/therapy/conceptGraph/ConceptSchemaPicker';
import { useHistorySheet } from '../../../hooks/useHistorySheet';
import { BottomSheetShell } from '../../BottomSheetShell';
import { SheetHead } from '../../SheetHead';
import type { ClientDetail } from '../clientSheetTypes';
import type { RecordKind } from './conceptTabModel';

// Выбор из всех схем или режимов: общий нижний лист (на компьютере — окно).
export function ConceptPicker({ kind, detail, onDone }: { kind: RecordKind; detail: ClientDetail; onDone: () => void }) {
  const goBack = useHistorySheet(onDone);
  const label = kind === 'schema' ? 'Все схемы' : 'Все режимы';
  return (
    <BottomSheetShell goBack={goBack} zIndex={300} label={label}>
      <SheetHead kind="sheet" title={kind === 'schema' ? 'Схемы' : 'Режимы'} onBack={goBack} />
      <section className="tcp-picker" aria-label={label}>
        {kind === 'schema'
          ? <ConceptSchemaPicker activeIds={detail.activeSchemaIds} onToggle={detail.toggleSchemaId} />
          : <ConceptModePicker activeModeIds={detail.activeModeIds} onToggle={detail.toggleModeId} />}
      </section>
    </BottomSheetShell>
  );
}
