import { Skeleton } from '../Skeleton';
import '../../styles/cabinet-skeletons.css';

/** Первый вход: что на экране, неизвестно — одна тихая плитка вместо обещанного списка. */
export const NeutralTile = () => (
  <div className="ds-card ds-card--tile sks-neutral" aria-hidden="true"><Skeleton width="min(60%, 240px)" height={16} /><Skeleton width="min(84%, 360px)" height={14} /></div>
);
