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

// Шапка вкладки в облике справочника (gr-head): eyebrow с именем клиента, serif-заголовок и подпись; справа «Схема»
// (главная кнопка: схема случая листом поверх) и «⋯» — показ клиенту, «Главное», экспорт, сверка и история.
// Под шапкой — строка статуса на месте поиска справочника: видит ли клиент схему и когда сохранено.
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
  // Пока идёт «Показ экрана», имени нет ни в шапке, ни в строке статуса.
  const named = !useScreenShare() && selectedClient;
  const who = named ? clientDisplayName(selectedClient) : 'Клиент';
  const openBrief = () => {
    api.trackEvent('concept_brief_open');
    setBrief(true);
  };
  return (
    <>
      <div className="pp-block pp-block--head gr-head tcp-head">
        <div className="pp-hero">
          <div className="pp-hero-body">
            <div className="ds-label">{named ? `Клиент · ${who}` : 'Клиент'}</div>
            <h2 className="pp-hero-title tcp-title">Концептуализация</h2>
            <p className="pp-hero-text">Схемы, режимы и цели клиента — одна карта случая</p>
          </div>
        </div>
        <div className="tcp-head-actions">
          <button type="button" className="ds-btn ds-btn--primary tcp-schema-btn" aria-haspopup="dialog" onClick={onSchema}>
            <MMIcon name="map" size={16} />Схема
          </button>
          <ConceptMoreMenu onExport={handleExport} exportEmpty={exportEmpty} share={share} onBrief={openBrief}
            extras={availableExtras(detail).map((key) => ({ key, label: extraTitle(detail, key) }))} onExtra={onExtra} />
        </div>
      </div>
      <ConceptStatusLine share={share} who={who}
        save={<SaveStatusLine status={saveStatus} savedAt={savedAt ?? detail.concept?.updatedAt} onRetry={retrySave} errorText={conceptError || undefined} align="right" />} />
      {exportCopied && <div role="status" className="tcp-status">Текст скопирован</div>}
      {brief && <ConceptBriefSheet detail={detail} onClose={() => setBrief(false)} />}
    </>
  );
}
