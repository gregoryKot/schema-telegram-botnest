import type { ClientDetail } from '../clientSheetTypes';
import { ConceptConcernCard } from './ConceptConcernCard';
import { ConceptModeCard } from './ConceptModeCard';
import { ConceptPickCard } from './ConceptPickCard';
import { SelectedSchemas } from './ConceptSelected';
import { ConceptSchemaPicker } from '../../../../../shared/src/therapy/conceptGraph/ConceptSchemaPicker';
import type { PickKind, PickRequest } from './ConceptDigestStart';

// Выбор актуальных схем и карта режимов (вид — карточки, в покое — только
// выбранное, пустой карточки нет); `pick` — нажатие «+ …» в «Коротко»; onGoToGraph — переход в вид «Схема» из карточки режимов.
export function ConceptPickers({ detail, pick, onGoToGraph }: { detail: ClientDetail; pick?: PickRequest | null; onGoToGraph?: () => void }) {
  const { activeSchemaIds, toggleSchemaId } = detail;
  const req = (k: PickKind) => (pick?.kind === k ? pick.n : 0);
  return (
    <div className="tcp-pickers">
      <ConceptPickCard
        title="Актуальные схемы"
        empty={activeSchemaIds.length === 0}
        request={req('schemas')}
        sub={`${activeSchemaIds.length} активны из 20`}
        selected={<SelectedSchemas ids={activeSchemaIds} />}
        editor={<ConceptSchemaPicker activeIds={activeSchemaIds} onToggle={toggleSchemaId} />}
      />
      <ConceptModeCard detail={detail} request={req('modes')} onGoToGraph={onGoToGraph} />
      <ConceptConcernCard detail={detail} request={req('concerns')} />
    </div>
  );
}
