import { useConceptGuide } from '../guide/useConceptGuide';
import { guideMarkClient } from '../guide/marks/useClientGuideMarks';
import type { AssignPreset } from '../assignTemplates';
import type { ClientDetail } from '../clientSheetTypes';
import { ConceptDigestGuide } from './ConceptDigestGuide';
import type { DigestRow } from '../../../../../shared/src/therapy/conceptGraph/conceptDigestModel';
import { ConceptDigestStart } from './ConceptDigestStart';
import { missingPicks, type PickKind } from './conceptPicks';
import { CONCEPT_SECTIONS, filledCount, type ConceptValues } from './conceptSections';

/**
 * «Коротко» со ссылками в справочник в виде «Поля»: свой useConceptGuide (в виде «Схема» он у графа) — план, отметки «Про клиента» и
 * «Дать заданием» те же. Журнала «Делали сегодня» нет: он правит связи схемы случая, а в этом виде её нет.
 * Сводка видна и пустой: счётчик разделов справа от заголовка, внизу — «с чего начать» и «+ Схемы / + Режимы / + Запрос» (onAdd).
 */
export function ConceptFieldsGuide({ detail, digestRows, onAssign, onOpenJournal, onAdd }: {
  detail: ClientDetail; digestRows: DigestRow[]; onAssign?: (preset: AssignPreset) => void; onOpenJournal?: () => void; onAdd: (k: PickKind) => void;
}) {
  const client = guideMarkClient(detail.selectedClient);
  const guide = useConceptGuide({
    onAssign, tasks: detail.clientTasks, onOpenJournal, plan: { clientId: detail.selectedClient?.telegramId }, client,
  });
  const missing = missingPicks(detail);
  const filled = filledCount(detail.localConcept as ConceptValues);
  const count = <span className="tcp-dg-count">Заполнено {filled} из {CONCEPT_SECTIONS.length}</span>;
  const start = <ConceptDigestStart missing={missing} empty={digestRows.length === 0 && missing.length === 3} onAdd={onAdd} />;
  return (
    <>
      <ConceptDigestGuide rows={digestRows} guide={guide.actions} onPlan={guide.planFrom} aside={count} footer={start} />
      {guide.sheets}
    </>
  );
}
