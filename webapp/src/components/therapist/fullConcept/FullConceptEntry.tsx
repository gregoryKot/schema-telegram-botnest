// Входы внизу вкладки «Концептуализация»: короткая по вопросам и полная. Сами экраны грузятся по тапу.
import { lazy, Suspense, useEffect } from 'react';
import { api } from '../../../api';
import type { SignKey } from '../../../../../shared/src/theme/entityLook';
import { CONCEPT_FORM_OPEN_EVENT, CONCEPT_FULL_OPEN_EVENT } from '../../../../../shared/src/share/analyticsFullConcept';
import { SignArt } from '../../art/SignArt';
import type { ClientDetail } from '../clientSheetTypes';
import '../../../styles/full-concept.css'; // стили входа нужны до открытия экрана

const FullConceptScreen = lazy(() => import('./FullConceptScreen').then((m) => ({ default: m.FullConceptScreen })));
const FormScreen = lazy(() => import('./form/FormScreen').then((m) => ({ default: m.FormScreen })));

export type ConceptScreen = 'form' | 'full';
const ENTRIES: { id: ConceptScreen; title: string; sub: string; sign: SignKey }[] = [
  { id: 'form', title: 'Заполнить по вопросам', sub: 'Эта же концептуализация по одному вопросу, супервизия и PDF.', sign: 'talk' },
  { id: 'full', title: 'Полная концептуализация', sub: 'Подробный разбор случая, отдельной записью.', sign: 'layers' },
];

/** open — экран открывают и отсюда, и из «⋯» вкладки. */
export function FullConceptEntry({ detail, open, onOpen: setOpen }: { detail: ClientDetail; open: ConceptScreen | null; onOpen: (screen: ConceptScreen | null) => void }) {
  useEffect(() => { if (open) api.trackEvent(open === 'form' ? CONCEPT_FORM_OPEN_EVENT : CONCEPT_FULL_OPEN_EVENT); }, [open]);
  const client = detail.selectedClient;
  if (!client) return null;
  const Screen = open === 'form' ? FormScreen : FullConceptScreen;
  // Экран — рядом с входом, а не внутри: стили строки входа не должны в него протекать.
  return (
    <>
    <div className="tcp-full-entries">
      {ENTRIES.map((e) => (
        <button key={e.id} type="button" className="ds-card ds-card--tile ds-card--nav ds-card--hover tcp-full-entry" aria-label={e.title} onClick={() => setOpen(e.id)}>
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
