// Силуэт вкладки карточки клиента: один на оболочку, список и данные карточки. Сверка с экраном — e2e-browser/skeleton-match.spec.ts.
import type { ClientTab } from './clientSheetTypes';
import { Ghost } from './Ghost';
import { NeutralTile } from './PageSkeletonParts';
import { shapeOf } from './shapeMemory';
import { ModeMapEditorSkeleton } from '../modeMap/ModeMapEditorSkeleton';
import '../../styles/shell-skeletons.css';

export function ClientTabSkeleton({ tab = 'overview' }: { tab?: ClientTab }) {
  if (tab === 'mode_map' && !shapeOf('page')) return <div className="tk-canvas sks-map-tab"><ModeMapEditorSkeleton /></div>;
  return <Ghost part="page" className="sks-ov-ghost"><div className="sks-ov tk-col"><NeutralTile /></div></Ghost>;
}
