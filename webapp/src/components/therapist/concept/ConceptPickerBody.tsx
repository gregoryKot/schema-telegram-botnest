import { ConceptModePicker } from '../../../../../shared/src/therapy/conceptGraph/ConceptModePicker';
import { ConceptSchemaPicker } from '../../../../../shared/src/therapy/conceptGraph/ConceptSchemaPicker';
import type { ClientDetail } from '../clientSheetTypes';
import type { RecordKind } from './conceptTabModel';

/** Содержимое листа выбора: заголовок и чипы по группам. */
export function ConceptPickerBody({ kind, detail }: { kind: RecordKind; detail: ClientDetail }) {
  return (
    <>
      <h2 className="tcp-picker-title">{kind === 'schema' ? 'Схемы' : 'Режимы'}</h2>
      {kind === 'schema'
        ? <ConceptSchemaPicker activeIds={detail.activeSchemaIds} onToggle={detail.toggleSchemaId} />
        : <ConceptModePicker activeModeIds={detail.activeModeIds} onToggle={detail.toggleModeId} />}
    </>
  );
}
