import type { CSSProperties } from 'react';
import { Skeleton } from '../Skeleton';
import '../../styles/shell-skeletons.css';

const paper = (hue: number) => ({ '--h': hue } as CSSProperties);
/** Бумага листа сессий — литерал, а не импорт cabinetLook: силуэт живёт в главном чанке, и cabinetLook
 *  (entityLook, справочник схем) утащил бы туда лишнее. Сверка с cabinetLook — TodaySkeletonBody.test.tsx. */
const SKELETON_SESSIONS_HUE = 240;

/** Тело силуэта «Сегодня» терапевта по форме экрана: строка из трёх счётчиков, лист неба
 *  «Сессий» со строками и кнопкой, справа заголовок и строки активности. Одно на загрузку раздела
 *  (TherapistTodaySkeleton, Suspense оболочки) и на загрузку клиентов самим экраном — под шапкой. */
export function TodaySkeletonBody({ label }: { label?: string }) {
  return (
    <div className="sks-today-th" role={label ? 'status' : undefined} aria-label={label}>
      <div className="sks-counters">
        {[0, 1, 2].map((k) => (
          <div key={k} className="sks-counter">
            <Skeleton width={22} height={18} radius={6} /><Skeleton width={72} height={11} />
          </div>
        ))}
      </div>
      <div className="sks-two sks-two--today">
        <div className="pp-paper sks-col sks-sessions" style={paper(SKELETON_SESSIONS_HUE)}>
          <Skeleton width="52%" height={22} />
          {[0, 1].map((i) => <div key={i} className="sks-session"><Skeleton width={52} height={22} /><Skeleton width={`${58 - i * 14}%`} height={14} /></div>)}
          <Skeleton width={190} height={48} radius={12} />
        </div>
        <div className="sks-col">
          <Skeleton width="56%" height={22} />
          <div className="sks-card">
            {[0, 1, 2].map((i) => (
              <div key={i} className="sks-row"><Skeleton width={36} height={36} radius="50%" /><div className="sks-col"><Skeleton width={`${62 - i * 12}%`} height={14} /><Skeleton width="40%" height={11} /></div></div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
