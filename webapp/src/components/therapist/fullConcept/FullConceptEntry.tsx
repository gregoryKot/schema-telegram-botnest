// Вход внизу вкладки «Концептуализация»; сам экран грузится по тапу.
import { lazy, Suspense, useState } from 'react';
import { api } from '../../../api';
import { CONCEPT_FULL_OPEN_EVENT } from '../../../../../shared/src/share/analyticsFullConcept';
import type { ClientDetail } from '../clientSheetTypes';

const FullConceptScreen = lazy(() => import('./FullConceptScreen').then((m) => ({ default: m.FullConceptScreen })));

export function FullConceptEntry({ detail }: { detail: ClientDetail }) {
  const [open, setOpen] = useState(false);
  const client = detail.selectedClient;
  if (!client) return null;
  // Экран — рядом с входом, а не внутри: стили строки входа не должны в него протекать.
  return (
    <>
    <div className="tcp-full-entry">
      <p className="ds-sub">Подробный разбор случая по вопросам. Запись отдельная: эта вкладка не меняется.</p>
      <button type="button" className="ds-btn ds-btn--secondary" onClick={() => { api.trackEvent(CONCEPT_FULL_OPEN_EVENT); setOpen(true); }}>
        Полная концептуализация
      </button>
    </div>
    {open && <Suspense fallback={null}><FullConceptScreen detail={detail} client={client} onClose={() => setOpen(false)} /></Suspense>}
    </>
  );
}
