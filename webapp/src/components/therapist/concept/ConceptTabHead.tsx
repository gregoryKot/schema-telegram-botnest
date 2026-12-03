import type { ClientDetail } from '../clientSheetTypes';
import { TabTitle } from '../TabTitle';
import { MMIcon } from '../../modeMapIcons';
import { SaveStatusLine } from '../../../../../shared/src/therapy/SaveStatusLine';
import { ConceptMoreMenu } from './ConceptMoreMenu';
import { ConceptBriefButton } from './ConceptBriefButton';
import { ConceptShareRow } from './ConceptShareRow';
import { availableExtras, extraTitle, type ConceptExtra } from './conceptExtras';

// Шапка вкладки (#879): статус сохранения, «Схема» (схема случая листом поверх) и «Главное» — свои кнопки,
// редкие действия — меню «⋯». Заголовок — на ≥768, группа tcp-head-actions. Под шапкой — «Показать клиенту» (ConceptShareRow).
export interface ConceptTabHeadProps {
  detail: ClientDetail;
  /** Открыть сверку с YSQ или историю версий (панель под вкладкой). */
  onExtra: (k: ConceptExtra) => void;
  /** Открыть схему случая поверх вкладки. */
  onSchema: () => void;
}

export function ConceptTabHead({ detail, onExtra, onSchema }: ConceptTabHeadProps) {
  const { saveStatus, savedAt, retrySave, conceptError, exportCopied, exportEmpty, handleExport } = detail;
  return (
    <>
      <div className="tcp-head">
        <TabTitle title="Концептуализация" motif="layers" className="tcp-head-title tb-tab-title--desk" />
        <div className="tcp-head-actions">
          <SaveStatusLine className="tcp-save" status={saveStatus} savedAt={savedAt} onRetry={retrySave} errorText={conceptError || undefined} align="right" />
          <button type="button" className="ds-btn ds-btn--secondary tcp-brief-btn" aria-haspopup="dialog" onClick={onSchema}>
            <MMIcon name="map" size={16} />Схема
          </button>
          <ConceptBriefButton detail={detail} />
          <ConceptMoreMenu onExport={handleExport} exportEmpty={exportEmpty}
            extras={availableExtras(detail).map((key) => ({ key, label: extraTitle(detail, key) }))} onExtra={onExtra} />
        </div>
      </div>
      {exportCopied && <div role="status" className="tcp-status">Текст скопирован</div>}
      <ConceptShareRow key={String(detail.selectedClient?.telegramId)} detail={detail} />
    </>
  );
}
