import { Skeleton } from '../Skeleton';
import { Ghost } from './Ghost';
import { NeutralTile } from './PageSkeletonParts';
import { shapeOf } from './shapeMemory';

/** «N сессий сегодня» под приветствием: место строки держим всегда, полоса — если в прошлый раз строка была. */
export function SessionsLineSkeleton() {
  const shape = shapeOf('today') && shapeOf('sessions');
  if (shapeOf('today') && !shape) return null; // пустой кабинет: строки нет
  return <p className="pp-hero-text sks-words">{shape ? <Skeleton width={shape.b[0]?.w} height={14} /> : '\u00a0'}</p>;
}

/** Силуэт «Сегодня» терапевта под шапкой; один на загрузку раздела (Suspense оболочки) и клиентов самим экраном. */
export const TodaySkeletonBody = ({ label }: { label?: string }) => (
  <div role={label ? 'status' : undefined} aria-label={label}><Ghost part="today"><NeutralTile /></Ghost></div>
);
