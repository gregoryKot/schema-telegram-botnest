import { useTr } from '../../../utils/addressForm';
import type { ClientDetail } from '../clientSheetTypes';
import { TabTitle } from '../TabTitle';
import type { ConceptView } from '../../../../../shared/src/therapy/conceptGraph/conceptView';
import { LineTabs } from '../../LineTabs';
import { SaveStatusLine } from '../../../../../shared/src/therapy/SaveStatusLine';
import { actionStatusText, type GraphActions } from './conceptHeadText';
import { ConceptMoreMenu } from './ConceptMoreMenu';
import { ConceptBriefButton } from './ConceptBriefButton';
import { ConceptShareRow } from './ConceptShareRow';
import { availableExtras, extraTitle, type ConceptExtra } from './conceptExtras';

const VIEW_TABS = [{ id: 'graph', label: 'Схема' }, { id: 'fields', label: 'Поля' }] as const;
// Шапка вкладки (#879): вид «Схема · Поля» (LineTabs quiet), статус сохранения, «Главное» — своя кнопка (главный путь
// перед сессией), редкие действия — меню «⋯» (занятость и отказ — строкой ActionStatus). Заголовок — на ≥768,
// группа tcp-head-actions. Под шапкой — «Показать клиенту» (ConceptShareRow), видна в обоих видах.
export interface ConceptTabHeadProps {
  detail: ClientDetail;
  view: ConceptView;
  onView: (v: ConceptView) => void;
  /** Есть только в виде «Схема»; ClientConceptGraph добавляет сам. */
  graph?: GraphActions;
  /** Открыть сверку с YSQ или историю версий (панель под вкладкой). */
  onExtra: (k: ConceptExtra) => void;
}

export function ConceptTabHead({ detail, view, onView, graph, onExtra }: ConceptTabHeadProps) {
  const { saveStatus, savedAt, retrySave, conceptError, exportCopied, exportEmpty, handleExport } = detail;
  return (
    <>
      <div className="tcp-head">
        <TabTitle title="Концептуализация" motif="layers" className="tcp-head-title tb-tab-title--desk" />
        <div className="tcp-head-actions">
          <SaveStatusLine className="tcp-save" status={saveStatus} savedAt={savedAt} onRetry={retrySave} errorText={conceptError || undefined} align="right" />
          <LineTabs look="quiet" className="lt-quiet--mark" label="Вид концептуализации" tabs={VIEW_TABS} value={view} onPick={onView} />
          <ConceptBriefButton detail={detail} />
          <ConceptMoreMenu onExport={handleExport} exportEmpty={exportEmpty} graph={graph}
            extras={availableExtras(detail).map((key) => ({ key, label: extraTitle(detail, key) }))} onExtra={onExtra} />
        </div>
      </div>
      <ActionStatus graph={graph} exportCopied={exportCopied} />
      <ConceptShareRow key={String(detail.selectedClient?.telegramId)} detail={detail} />
    </>
  );
}

function ActionStatus({ graph, exportCopied }: { graph?: GraphActions; exportCopied: boolean }) {
  const tr = useTr();
  const s = actionStatusText(graph, exportCopied, tr);
  if (!s) return null;
  return (
    <div role={s.err ? 'alert' : 'status'} className={`tcp-status${s.err ? ' is-err' : ''}`}>{s.text}</div>
  );
}
