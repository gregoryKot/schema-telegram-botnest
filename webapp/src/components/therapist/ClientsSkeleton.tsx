import { ClientListHero } from './ClientListHero';
import { Ghost } from './Ghost';
import { NeutralTile } from './PageSkeletonParts';

/** Силуэт «Клиентов»: экран прошлого раза, впервые — настоящий заголовок и одна тихая плитка. */
export const ClientsSkeleton = () => (
  <Ghost part="page" className="ds-page tc-page">
    <div className="ds-page tc-page sks-page sks-wide" aria-hidden="true">
      <ClientListHero counts={{ total: 0, sessions: 0 }} formVisible onToggle={() => undefined} />
      <NeutralTile />
    </div>
  </Ghost>
);
