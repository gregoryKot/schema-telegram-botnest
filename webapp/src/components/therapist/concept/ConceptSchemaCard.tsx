import { ConceptSchemaPicker } from '../../../../../shared/src/therapy/conceptGraph/ConceptSchemaPicker';
import type { ClientDetail } from '../clientSheetTypes';
import { ConceptPickCard } from './ConceptPickCard';
import { ConceptRecordRows, type RecordFocus } from './ConceptRecordRows';

// «Актуальные схемы» вида «Поля»: выбранные схемы строками-записями (убеждение, опыт, потребности правятся на месте
// тем же редактором, что в виде «Схема»); все двадцать — по «Изменить» или «Добавить».
export function ConceptSchemaCard({ detail, focus }: { detail: ClientDetail; focus?: RecordFocus | null }) {
  const { activeSchemaIds, toggleSchemaId } = detail;
  return (
    <ConceptPickCard
      title="Актуальные схемы"
      sub={`${activeSchemaIds.length} активны из 20`}
      empty={activeSchemaIds.length === 0}
      selected={<ConceptRecordRows detail={detail} kind="schema" focus={focus} />}
      editor={<ConceptSchemaPicker activeIds={activeSchemaIds} onToggle={toggleSchemaId} />}
    />
  );
}
