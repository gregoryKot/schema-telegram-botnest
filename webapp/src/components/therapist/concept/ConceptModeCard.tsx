import { ConceptModePicker } from '../../../../../shared/src/therapy/conceptGraph/ConceptModePicker';
import { ModeSchemasList } from '../../../../../shared/src/therapy/conceptGraph/ModeSchemasList';
import type { ClientDetail } from '../clientSheetTypes';
import { ConceptPickCard } from './ConceptPickCard';
import { SelectedModes } from './ConceptSelected';
import { useGuideTermOpen } from '../guide/guideTermContext';

// «Карта режимов» вида «Поля»: выбранные режимы (весь перечень — по «Изменить»)
// и схемы за ними из modeLinks (черновик сильнее сервера, #879); связи здесь
// только читаются, правятся в виде «Схема» (onGoToGraph).
export function ConceptModeCard({ detail, request, onGoToGraph }: { detail: ClientDetail; request?: number; onGoToGraph?: () => void }) {
  const { activeModeIds, toggleModeId, localConcept, concept } = detail;
  const open = useGuideTermOpen();
  return (
    <ConceptPickCard
      title="Карта режимов"
      sub={`${activeModeIds.length} в работе`}
      empty={activeModeIds.length === 0}
      request={request}
      selected={<SelectedModes ids={activeModeIds} />}
      editor={<ConceptModePicker activeModeIds={activeModeIds} onToggle={toggleModeId} />}
    >
      <ModeSchemasList activeModeIds={activeModeIds} modeLinks={localConcept.modeLinks ?? concept?.modeLinks} onGoToGraph={onGoToGraph} onOpen={open ?? undefined} />
    </ConceptPickCard>
  );
}
