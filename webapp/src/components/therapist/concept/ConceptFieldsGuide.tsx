import { useConceptGuide } from '../guide/useConceptGuide';
import { guideMarkClient } from '../guide/marks/useClientGuideMarks';
import type { AssignPreset } from '../assignTemplates';
import type { ClientDetail } from '../clientSheetTypes';
import { ConceptDigestGuide } from './ConceptDigestGuide';
import type { DigestRow } from '../../../../../shared/src/therapy/conceptGraph/conceptDigestModel';

/**
 * «Коротко» со ссылками в справочник в виде «Поля»: свой useConceptGuide (в виде «Схема» он у графа) — план, отметки «Про клиента» и
 * «Дать заданием» те же. Журнала «Делали сегодня» нет: он правит связи схемы случая, а в этом виде её нет.
 */
export function ConceptFieldsGuide({ detail, digestRows, onAssign, onOpenJournal }: { detail: ClientDetail; digestRows: DigestRow[]; onAssign?: (preset: AssignPreset) => void; onOpenJournal?: () => void }) {
  const client = guideMarkClient(detail.selectedClient);
  const guide = useConceptGuide({
    onAssign, tasks: detail.clientTasks, onOpenJournal, plan: { clientId: detail.selectedClient?.telegramId }, client,
  });
  return (
    <>
      <ConceptDigestGuide rows={digestRows} guide={guide.actions} onPlan={guide.planFrom} />
      {guide.sheets}
    </>
  );
}
