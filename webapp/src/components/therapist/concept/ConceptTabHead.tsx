import { useState } from 'react';
import { api } from '../../../api';
import type { ClientDetail } from '../clientSheetTypes';
import { SaveStatusLine } from '../../../../../shared/src/therapy/SaveStatusLine';
import { ConceptMoreMenu } from './ConceptMoreMenu';
import { ConceptBriefSheet } from './ConceptBriefSheet';
import { ConceptStatusLine } from './ConceptShareRow';
import { useClientConceptShare } from './useConceptShare';
import { availableExtras, extraTitle, type ConceptExtra } from './conceptExtras';
import { ConceptHeadRow } from './ConceptHeadRow';
import { CONCEPT_BRIEF_OPEN_EVENT } from '../../../../../shared/src/share/analytics';
// Шапка вкладки — одна тихая строка (заголовок уже во вкладках карточки): сохранение и показ клиенту слева,
// справа «⋯» — схема случая окном поверх, показ клиенту, «Главное», экспорт, сверка, история.
export interface ConceptTabHeadProps {
  detail: ClientDetail;
  /** Открыть сверку с YSQ или историю версий (панель под вкладкой). */
  onExtra: (k: ConceptExtra) => void;
  /** Открыть схему случая поверх вкладки. */
  onSchema: () => void; onForm?: () => void; empty: boolean;
  /** Вместо бланка — пустой блок «Начни с одной схемы». */
  bare?: boolean;
}

export function ConceptTabHead({ detail, empty, bare = false, onExtra, onSchema, onForm }: ConceptTabHeadProps) {
  const { saveStatus, savedAt, retrySave, conceptError, exportCopied, exportEmpty, handleExport } = detail;
  const live = useClientConceptShare(detail);
  const share = empty && !live?.shared ? null : live; // пустое показывать нечего, показанное можно скрыть
  const [brief, setBrief] = useState(false);
  const openBrief = () => {
    api.trackEvent(CONCEPT_BRIEF_OPEN_EVENT); setBrief(true);
  };
  const extras = availableExtras(detail).map((key) => ({ key, label: extraTitle(detail, key) }));
  const actions = (
    <div className="tcp-head-actions">
      <ConceptMoreMenu onForm={onForm} onSchema={onSchema} onExport={handleExport} exportEmpty={exportEmpty} share={share} onBrief={openBrief} extras={extras} onExtra={onExtra} />
    </div>
  );
  return (
    <>
      <ConceptHeadRow bare={bare && !share && saveStatus === 'idle'} actions={actions}>
        {(inline) => <ConceptStatusLine share={share} who="Клиент" actions={inline}
          save={<SaveStatusLine status={saveStatus} savedAt={savedAt ?? detail.concept?.updatedAt} onRetry={retrySave} errorText={conceptError || undefined} />} />}
      </ConceptHeadRow>
      {exportCopied && <div role="status" className="tcp-status">Текст скопирован</div>}
      {brief && <ConceptBriefSheet detail={detail} onClose={() => setBrief(false)} />}
    </>
  );
}
