import { ConceptModePicker } from '../../../../../shared/src/therapy/conceptGraph/ConceptModePicker';
import type { ClientDetail } from '../clientSheetTypes';
import { ConceptPickCard } from './ConceptPickCard';
import { ConceptRecordRows, type RecordFocus } from './ConceptRecordRows';

// «Карта режимов» вида «Поля»: выбранные режимы строками-записями (alias, «Откуда режим», потребности,
// схемы правятся на месте тем же редактором, что в виде «Схема»); весь перечень — по «Изменить».
export function ConceptModeCard({ detail, focus }: { detail: ClientDetail; focus?: RecordFocus | null }) {
  const { activeModeIds, toggleModeId } = detail;
  return (
    <ConceptPickCard
      title="Карта режимов"
      sub={`${activeModeIds.length} в работе`}
      empty={activeModeIds.length === 0}
      selected={<ConceptRecordRows detail={detail} kind="mode" focus={focus} />}
      editor={<ConceptModePicker activeModeIds={activeModeIds} onToggle={toggleModeId} />}
    />
  );
}
