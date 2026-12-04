import { useState } from 'react';
import { api } from '../../../api';
import { clientDisplayName } from '../../../../../shared/src/therapy/clientInitials';
import type { ClientDetail } from '../clientSheetTypes';
import { MMIcon } from '../../modeMapIcons';
import { useScreenShare } from '../../appShell/screenShareMode';
import { SaveStatusLine } from '../../../../../shared/src/therapy/SaveStatusLine';
import { ConceptMoreMenu } from './ConceptMoreMenu';
import { ConceptBriefSheet } from './ConceptBriefSheet';
import { ConceptStatusLine } from './ConceptShareRow';
import { useClientConceptShare } from './useConceptShare';
import { availableExtras, extraTitle, type ConceptExtra } from './conceptExtras';

// Шапка вкладки — одна тихая строка (заголовок уже во вкладках карточки): сохранение и показ клиенту слева,
// справа «Схема» (вторичная кнопка: схема случая окном поверх) и «⋯» — показ клиенту, «Главное», экспорт, сверка, история.
export interface ConceptTabHeadProps {
  detail: ClientDetail;
  /** Открыть сверку с YSQ или историю версий (панель под вкладкой). */
  onExtra: (k: ConceptExtra) => void;
  /** Открыть схему случая поверх вкладки. */
  onSchema: () => void;
}

export function ConceptTabHead({ detail, onExtra, onSchema }: ConceptTabHeadProps) {
  const { saveStatus, savedAt, retrySave, conceptError, exportCopied, exportEmpty, handleExport, selectedClient } = detail;
  const share = useClientConceptShare(detail);
  const [brief, setBrief] = useState(false);
  // Пока идёт «Показ экрана», имени в строке статуса нет.
  const named = !useScreenShare() && selectedClient;
  const who = named ? clientDisplayName(selectedClient) : 'Клиент';
  const openBrief = () => {
    api.trackEvent('concept_brief_open');
    setBrief(true);
  };
  return (
    <>
      <ConceptStatusLine share={share} who={who}
        save={<SaveStatusLine status={saveStatus} savedAt={savedAt ?? detail.concept?.updatedAt} onRetry={retrySave} errorText={conceptError || undefined} />}
        actions={(
          <div className="tcp-head-actions">
            <button type="button" className="ds-btn ds-btn--secondary tcp-schema-btn" aria-haspopup="dialog" onClick={onSchema}>
              <MMIcon name="map" size={16} />Схема
            </button>
            <ConceptMoreMenu onExport={handleExport} exportEmpty={exportEmpty} share={share} onBrief={openBrief}
              extras={availableExtras(detail).map((key) => ({ key, label: extraTitle(detail, key) }))} onExtra={onExtra} />
          </div>
        )} />
      {exportCopied && <div role="status" className="tcp-status">Текст скопирован</div>}
      {brief && <ConceptBriefSheet detail={detail} onClose={() => setBrief(false)} />}
    </>
  );
}
