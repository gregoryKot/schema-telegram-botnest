import type { ReactNode } from 'react';
import { useTr } from '../../../utils/addressForm';
import type { ConceptShare } from './useConceptShare';
import { conceptShareError, conceptShareStatus } from './conceptShareText';

// Тихая строка вместо шапки вкладки: «Сохранено…», видит ли клиент схему и «Показать/Скрыть» (переключатель из «⋯»), справа — действия.
export function ConceptStatusLine({ share, who, save, actions }: { share: ConceptShare | null; who: string; save: ReactNode; actions?: ReactNode }) {
  const tr = useTr();
  return (
    <>
      <div className="tcp-status-line">
        <span className="tcp-status-info">
          <span className="tcp-status-saved">{save}</span>
          {share && (<>
            <span className={`tcp-status-dot${share.shared ? ' is-on' : ''}`} aria-hidden="true" />
            <span className="tcp-status-text">{conceptShareStatus(share.sharedAt, who)}</span>
            <button type="button" className="ds-link tcp-status-act" disabled={share.busy} onClick={() => void share.toggle()}>{share.shared ? 'Скрыть' : 'Показать'}</button>
          </>)}
        </span>
        {actions}
      </div>
      {share?.failed && <div role="alert" className="tcp-status is-err">{conceptShareError(tr)}</div>}
    </>
  );
}
