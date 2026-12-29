// Входы внизу вкладки «Концептуализация»: короткая по вопросам и полная. Сами экраны грузятся по тапу.
import { lazy, Suspense, useState } from 'react';
import { api } from '../../../api';
import type { SignKey } from '../../../../../shared/src/theme/entityLook';
import { CONCEPT_FORM_OPEN_EVENT, CONCEPT_FULL_OPEN_EVENT } from '../../../../../shared/src/share/analyticsFullConcept';
import { SignArt } from '../../art/SignArt';
import type { ClientDetail } from '../clientSheetTypes';
import '../../../styles/full-concept.css'; // стили входа нужны до открытия экрана

const FullConceptScreen = lazy(() => import('./FullConceptScreen').then((m) => ({ default: m.FullConceptScreen })));
const FormScreen = lazy(() => import('./form/FormScreen').then((m) => ({ default: m.FormScreen })));

const ENTRIES: { id: 'form' | 'full'; title: string; sub: string; sign: SignKey; event: string }[] = [
  { id: 'form', title: 'Заполнить по вопросам', sub: 'Эта же концептуализация по одному вопросу, супервизия и PDF.', sign: 'talk', event: CONCEPT_FORM_OPEN_EVENT },
  { id: 'full', title: 'Полная концептуализация', sub: 'Подробный разбор случая, отдельной записью.', sign: 'layers', event: CONCEPT_FULL_OPEN_EVENT },
];

export function FullConceptEntry({ detail }: { detail: ClientDetail }) {
  const [open, setOpen] = useState<'form' | 'full' | null>(null);
  const client = detail.selectedClient;
  if (!client) return null;
  const Screen = open === 'form' ? FormScreen : FullConceptScreen;
  // Экран — рядом с входом, а не внутри: стили строки входа не должны в него протекать.
  return (
    <>
    <div className="tcp-full-entries">
      {ENTRIES.map((e) => (
        <button key={e.id} type="button" className="ds-card ds-card--tile ds-card--nav ds-card--hover tcp-full-entry" aria-label={e.title} onClick={() => { api.trackEvent(e.event); setOpen(e.id); }}>
          <span className="pp-row-art" aria-hidden="true"><SignArt sign={e.sign} size="row" /></span>
          <span className="tcp-full-entry-text">
            <span className="tcp-full-entry-title">{e.title}</span>
            <span className="ds-sub">{e.sub}</span>
          </span>
          <span className="ds-chev" aria-hidden="true" />
        </button>
      ))}
    </div>
    {open && <Suspense fallback={null}><Screen detail={detail} client={client} onClose={() => setOpen(null)} /></Suspense>}
    </>
  );
}
