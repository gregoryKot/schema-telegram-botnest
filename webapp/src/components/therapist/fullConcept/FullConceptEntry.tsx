// Вход внизу вкладки «Концептуализация»; сам экран грузится по тапу.
import { lazy, Suspense, useState } from 'react';
import { api } from '../../../api';
import { CONCEPT_FULL_OPEN_EVENT } from '../../../../../shared/src/share/analyticsFullConcept';
import { SignArt } from '../../art/SignArt';
import type { ClientDetail } from '../clientSheetTypes';
import '../../../styles/full-concept.css'; // стили входа нужны до открытия экрана

const FullConceptScreen = lazy(() => import('./FullConceptScreen').then((m) => ({ default: m.FullConceptScreen })));

export function FullConceptEntry({ detail }: { detail: ClientDetail }) {
  const [open, setOpen] = useState(false);
  const client = detail.selectedClient;
  if (!client) return null;
  // Экран — рядом с входом, а не внутри: стили строки входа не должны в него протекать.
  return (
    <>
    <button type="button" className="tcp-full-entry" aria-label="Полная концептуализация" onClick={() => { api.trackEvent(CONCEPT_FULL_OPEN_EVENT); setOpen(true); }}>
      <span className="pp-row-art" aria-hidden="true"><SignArt sign="layers" size="row" /></span>
      <span className="tcp-full-entry-text">
        <span className="tcp-full-entry-title">Полная концептуализация</span>
        <span className="ds-sub">Разбор случая по одному вопросу. Запись отдельная, эта вкладка не меняется.</span>
      </span>
      <span className="tcp-full-entry-go" aria-hidden="true"><span className="tcp-full-entry-word">открыть </span>→</span>
    </button>
    {open && <Suspense fallback={null}><FullConceptScreen detail={detail} client={client} onClose={() => setOpen(false)} /></Suspense>}
    </>
  );
}
