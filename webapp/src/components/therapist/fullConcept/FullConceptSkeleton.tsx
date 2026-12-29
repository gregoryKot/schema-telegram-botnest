// Силуэт «Полной концептуализации»: экран, каким он открылся в прошлый раз; впервые — настоящее оглавление и тихая плитка
// вместо вопроса. На телефоне открывается оглавление: вопрос прячет data-view.
import { Ghost } from '../Ghost';
import { NeutralTile } from '../PageSkeletonParts';
import { FcAside } from './FcAside';

const nothing = () => undefined;

export const FullConceptSkeleton = () => (
  <div aria-busy="true" data-testid="full-concept-skeleton" inert>
    <Ghost part="full" className="fc">
      <div className="fc" data-view="toc" aria-hidden="true">
        <FcAside questions={[]} doc={{}} currentChapter="person" onOpen={nothing} onCase={nothing} onExample={nothing} onResume={nothing} />
        <div className="fc-main"><NeutralTile /></div>
      </div>
    </Ghost>
  </div>
);
