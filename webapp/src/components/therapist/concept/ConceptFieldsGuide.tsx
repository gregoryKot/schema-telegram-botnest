import { useConceptGuide } from '../guide/useConceptGuide';
import { guideMarkClient } from '../guide/marks/useClientGuideMarks';
import type { AssignPreset } from '../assignTemplates';
import type { ClientDetail } from '../clientSheetTypes';
import { ConceptGuideBlock } from './ConceptGuideBlock';

/**
 * «В справочнике» в виде «Поля»: свой useConceptGuide (в виде «Схема» он у графа) — план, отметки «Про клиента» и
 * «Дать заданием» те же. Журнала «Делали сегодня» нет: он правит связи схемы случая, а в этом виде её нет.
 */
export function ConceptFieldsGuide({ detail, onAssign, onOpenJournal }: { detail: ClientDetail; onAssign?: (preset: AssignPreset) => void; onOpenJournal?: () => void }) {
  const client = guideMarkClient(detail.selectedClient);
  const guide = useConceptGuide({
    onAssign, tasks: detail.clientTasks, onOpenJournal, plan: { clientId: detail.selectedClient?.telegramId }, client,
  });
  return (
    <>
      <ConceptGuideBlock guide={guide.actions} onPlan={guide.planFrom} />
      {guide.sheets}
    </>
  );
}
