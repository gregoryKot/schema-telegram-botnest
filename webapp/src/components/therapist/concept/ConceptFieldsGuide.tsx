import { useConceptGuide } from '../guide/useConceptGuide';
import { guideMarkClient } from '../guide/marks/useClientGuideMarks';
import type { AssignPreset } from '../assignTemplates';
import type { ClientDetail } from '../clientSheetTypes';
import { ConceptDigestGuide } from './ConceptDigestGuide';
import type { DigestRow } from '../../../../../shared/src/therapy/conceptGraph/conceptDigestModel';

/**
 * «Коротко» вкладки: свой useConceptGuide (у листа «Схема случая» — свой) — план, отметки «Про клиента» и
 * «Дать заданием» те же. Журнала «Делали сегодня» нет: он правит связи схемы случая, а на вкладке схемы случая нет.
 * Тап по схеме или режиму раскрывает их запись ниже (onOpenRecord).
 */
export function ConceptFieldsGuide({ detail, digestRows, onAssign, onOpenJournal, onOpenRecord }: {
  detail: ClientDetail; digestRows: DigestRow[]; onAssign?: (preset: AssignPreset) => void; onOpenJournal?: () => void;
  onOpenRecord: (kind: 'schema' | 'mode', id: string) => void;
}) {
  const client = guideMarkClient(detail.selectedClient);
  const guide = useConceptGuide({
    onAssign, tasks: detail.clientTasks, onOpenJournal, plan: { clientId: detail.selectedClient?.telegramId }, client,
  });
  return (
    <>
      <ConceptDigestGuide rows={digestRows} guide={guide.actions} onPlan={guide.planFrom} onOpenRecord={onOpenRecord} />
      {guide.sheets}
    </>
  );
}
