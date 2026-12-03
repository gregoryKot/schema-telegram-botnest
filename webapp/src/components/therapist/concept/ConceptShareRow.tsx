import type { ReactNode } from 'react';
import { useTr } from '../../../utils/addressForm';
import type { ConceptShare } from './useConceptShare';
import { conceptShareError, conceptShareStatus } from './conceptShareText';

// Строка статуса на месте поиска справочника: видит ли клиент схему и «Показать/Скрыть» (тот же переключатель, что в «⋯»),
// справа — сохранение. Офлайн-клиенту показывать некому — только сохранение.
export function ConceptStatusLine({ share, who, save }: { share: ConceptShare | null; who: string; save: ReactNode }) {
  const tr = useTr();
  return (
    <>
      <div className="tcp-status-line">
        {share && (
          <>
            <span className={`tcp-status-dot${share.shared ? ' is-on' : ''}`} aria-hidden="true" />
            <span>{conceptShareStatus(share.sharedAt, who)}</span>
            <button type="button" className="ds-link tcp-status-act" disabled={share.busy} onClick={() => void share.toggle()}>
              {share.shared ? 'Скрыть' : 'Показать'}
            </button>
          </>
        )}
        <span className="tcp-status-saved">{save}</span>
      </div>
      {share?.failed && <div role="alert" className="tcp-status is-err">{conceptShareError(tr)}</div>}
    </>
  );
}
