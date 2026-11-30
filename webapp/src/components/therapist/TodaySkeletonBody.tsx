import type { CSSProperties } from 'react';
import { Skeleton } from '../Skeleton';
import '../../styles/shell-skeletons.css';

const paper = (hue: number) => ({ '--h': hue } as CSSProperties);
/** Бумага листа сессий — литерал, а не импорт cabinetLook: силуэт живёт в главном чанке, и cabinetLook
 *  (entityLook, справочник схем) утащил бы туда лишнее. Сверка с cabinetLook — TodaySkeletonBody.test.tsx. */
const SKELETON_SESSIONS_HUE = 240;

/** Тело силуэта «Сегодня» терапевта по форме экрана (#1840, П2): строка счётчиков, лист неба «Сессий» со строками
 *  на бумаге и кнопкой, рядом «Требуют внимания», ниже строки активности между линиями. Одно на загрузку раздела
 *  (TherapistTodaySkeleton, Suspense оболочки) и на загрузку клиентов самим экраном — под шапкой. */
export function TodaySkeletonBody({ label }: { label?: string }) {
  const row = (i: number) => (
    <div key={i} className="sks-row sks-row--line"><Skeleton width={32} height={32} radius="50%" /><div className="sks-col"><Skeleton width={`${62 - i * 12}%`} height={14} /><Skeleton width="40%" height={11} /></div></div>
  );
  return (
    <div className="sks-today-th" role={label ? 'status' : undefined} aria-label={label}>
      <div className="sks-counts"><Skeleton width="56%" height={18} /></div>
      <div className="sks-two">
        <div className="pp-paper sks-col sks-sessions" style={paper(SKELETON_SESSIONS_HUE)}>
          <Skeleton width="36%" height={12} />
          {[0, 1].map((i) => <div key={i} className="sks-session"><Skeleton width={52} height={22} /><Skeleton width={`${58 - i * 14}%`} height={14} /></div>)}
          <Skeleton width={220} height={48} radius={12} />
        </div>
        <div className="sks-col"><Skeleton width="56%" height={22} /><div className="sks-rows">{row(0)}</div></div>
      </div>
      <div className="sks-col"><Skeleton width="30%" height={22} /><div className="sks-rows">{[0, 1, 2].map(row)}</div></div>
    </div>
  );
}
