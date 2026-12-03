import type { ClientDetail } from '../clientSheetTypes';
import { MMIcon } from '../../modeMapIcons';
import { SaveStatusLine } from '../../../../../shared/src/therapy/SaveStatusLine';
import { ConceptMoreMenu } from './ConceptMoreMenu';
import { ConceptBriefButton } from './ConceptBriefButton';
import { ConceptShareLine } from './ConceptShareRow';
import { useClientConceptShare } from './useConceptShare';
import { availableExtras, extraTitle, type ConceptExtra } from './conceptExtras';

// Шапка вкладки (#879) в облике справочника: serif-заголовок и тихая строка «клиент видит / не видит» под ним; справа статус
// сохранения, «Схема» (главная кнопка: схема случая листом поверх), «Главное» и «⋯» — показ клиенту и редкие действия.
export interface ConceptTabHeadProps {
  detail: ClientDetail;
  /** Открыть сверку с YSQ или историю версий (панель под вкладкой). */
  onExtra: (k: ConceptExtra) => void;
  /** Открыть схему случая поверх вкладки. */
  onSchema: () => void;
}

export function ConceptTabHead({ detail, onExtra, onSchema }: ConceptTabHeadProps) {
  const { saveStatus, savedAt, retrySave, conceptError, exportCopied, exportEmpty, handleExport } = detail;
  const share = useClientConceptShare(detail);
  return (
    <>
      <div className="tcp-head">
        <div className="tcp-head-title">
          <h2 className="pp-hero-title tcp-title">Концептуализация</h2>
          <ConceptShareLine share={share} />
        </div>
        <div className="tcp-head-actions">
          <SaveStatusLine className="tcp-save" status={saveStatus} savedAt={savedAt} onRetry={retrySave} errorText={conceptError || undefined} align="right" />
          <button type="button" className="ds-btn ds-btn--primary tcp-brief-btn" aria-haspopup="dialog" onClick={onSchema}>
            <MMIcon name="map" size={16} />Схема
          </button>
          <ConceptBriefButton detail={detail} />
          <ConceptMoreMenu onExport={handleExport} exportEmpty={exportEmpty} share={share}
            extras={availableExtras(detail).map((key) => ({ key, label: extraTitle(detail, key) }))} onExtra={onExtra} />
        </div>
      </div>
      {exportCopied && <div role="status" className="tcp-status">Текст скопирован</div>}
    </>
  );
}
