import { scrollIntoViewSafe } from '../../../../../shared/src/utils/scrollIntoView';
import { useEffect, useRef } from 'react';
import type { ClientDetail } from '../clientSheetTypes';
import { ConceptVersionHistory } from './ConceptVersionHistory';
import { YsqCrossCheckLive } from './YsqCrossCheckLive';
import { extraTitle, type ConceptExtra } from './conceptExtras';

// Сверка с YSQ или история версий — открываются пунктом меню «Ещё действия» и встают под содержанием вкладки,
// с кнопкой «Закрыть». Раньше обе висели свёрнутыми строками под вкладкой на каждом открытии.
export function ConceptExtraPanel({ detail, which, onClose }: { detail: ClientDetail; which: ConceptExtra; onClose: () => void }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    scrollIntoViewSafe(ref.current, { block: 'start' });
  }, [which]);
  const title = extraTitle(detail, which);
  return (
    <section ref={ref} className="tcp-extra" aria-label={title}>
      <div className="ds-head-row">
        <h3 className="ds-h3">{title}</h3>
        <button type="button" className="ds-btn ds-btn--secondary" onClick={onClose}>Закрыть</button>
      </div>
      {which === 'ysq' ? <YsqCrossCheckLive detail={detail} /> : <ConceptVersionHistory detail={detail} />}
    </section>
  );
}
