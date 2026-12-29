import { PageHeader } from '../PageHeader';
import { Ghost } from './Ghost';
import { NeutralTile } from './PageSkeletonParts';

/** Силуэт «Клиентов»: экран прошлого раза, впервые — настоящий заголовок и одна тихая плитка. */
export const ClientsSkeleton = () => (
  <Ghost part="page" className="ds-page tc-page">
    <div className="ds-page tc-page sks-page sks-wide" aria-hidden="true"><PageHeader eyebrow={'\u00a0'} title="Клиенты" /><NeutralTile /></div>
  </Ghost>
);
