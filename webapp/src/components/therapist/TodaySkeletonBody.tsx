import type { CSSProperties } from 'react';
import { Skeleton } from '../Skeleton';
import '../../styles/shell-skeletons.css';

const paper = (hue: number) => ({ '--h': hue } as CSSProperties);
/** Бумага листа сессий — литерал, а не импорт cabinetLook: силуэт живёт в главном чанке, и cabinetLook
 *  (entityLook, справочник схем) утащил бы туда лишнее. Сверка с cabinetLook — TodaySkeletonBody.test.tsx. */
const SKELETON_SESSIONS_HUE = 240;

/** Силуэт «Сегодня» терапевта: счётчики, лист «Сессий», «Требуют внимания» (с 1024 справа), «Активность» на всю ширину.
 *  Одно на загрузку раздела (Suspense оболочки) и на загрузку клиентов самим экраном — под шапкой. */
export function TodaySkeletonBody({ label }: { label?: string }) {
  const rows = (n: number) => (
    <div className="sks-rows">
      {Array.from({ length: n }, (_, i) => (
        <div key={i} className="sks-row sks-row--line"><Skeleton width={36} height={36} radius="50%" /><div className="sks-col"><Skeleton width={`${62 - i * 12}%`} height={14} /><Skeleton width="40%" height={11} /></div></div>
      ))}
    </div>
  );
  return (
    <div className="sks-today-th" role={label ? 'status' : undefined} aria-label={label}>
      <div className="sks-counters">
        {[0, 1, 2].map((k) => (
          <div key={k} className="sks-counter">
            <Skeleton width={22} height={18} radius={6} /><Skeleton width={72} height={11} />
          </div>
        ))}
      </div>
      <div className="sks-grid">
        <div className="pp-paper sks-col sks-sessions" style={paper(SKELETON_SESSIONS_HUE)}>
          <Skeleton width="36%" height={12} />
          {[0, 1].map((i) => <div key={i} className="sks-session"><Skeleton width={52} height={22} /><Skeleton width={`${58 - i * 14}%`} height={14} /></div>)}
          <Skeleton width={220} height={48} radius={12} />
        </div>
        <div className="sks-col"><Skeleton width="48%" height={22} />{rows(1)}</div>
        <div className="sks-col sks-wide"><Skeleton width="34%" height={22} />{rows(3)}</div>
      </div>
    </div>
  );
}
