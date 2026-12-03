import type { ClientDetail } from '../clientSheetTypes';
import { ConceptConcernCard } from './ConceptConcernCard';
import { ConceptModeCard } from './ConceptModeCard';
import { ConceptPickCard } from './ConceptPickCard';
import { ConceptRecordRows } from './ConceptRecordRows';
import { ConceptSchemaPicker } from '../../../../../shared/src/therapy/conceptGraph/ConceptSchemaPicker';
import type { PickKind, PickRequest } from './conceptPicks';

// Выбор актуальных схем и карта режимов (вид — карточки, в покое — только
// выбранное строками-записями, пустой карточки нет); `pick` — нажатие «+ …» в «Коротко».
export function ConceptPickers({ detail, pick }: { detail: ClientDetail; pick?: PickRequest | null }) {
  const { activeSchemaIds, toggleSchemaId } = detail;
  const req = (k: PickKind) => (pick?.kind === k ? pick.n : 0);
  return (
    <div className="tcp-pickers">
      <ConceptPickCard
        title="Актуальные схемы"
        empty={activeSchemaIds.length === 0}
        request={req('schemas')}
        sub={`${activeSchemaIds.length} активны из 20`}
        selected={<ConceptRecordRows detail={detail} kind="schema" />}
        editor={<ConceptSchemaPicker activeIds={activeSchemaIds} onToggle={toggleSchemaId} />}
      />
      <ConceptModeCard detail={detail} request={req('modes')} />
      <ConceptConcernCard detail={detail} request={req('concerns')} />
    </div>
  );
}
