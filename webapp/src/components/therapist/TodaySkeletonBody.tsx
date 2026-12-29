import { Skeleton } from '../Skeleton';
import { ClientTilesSkeleton } from './ClientTilesSkeleton';
import { EmptySkeleton } from './PageSkeletonParts';
import { shapeRows, wasEmpty } from './shapeMemory';

/** Группа плиток «Требуют внимания» / «Остальные клиенты»; пустой группы нет. */
const Group = ({ rows, alert }: { rows: (number | undefined)[]; alert?: boolean }) => rows.length === 0 ? null : (
  <div className="sks-tt-block">
    <div className="sks-tt-h"><Skeleton width={180} height={20} /></div>
    <ClientTilesSkeleton rows={rows} alert={alert} />
  </div>
);

/** Силуэт «Сегодня» терапевта под шапкой: поле «Сессии сегодня» с плитками «время + имя» и группы плиток клиентов.
 *  Один на загрузку раздела (Suspense оболочки) и на загрузку клиентов самим экраном. Поле тихое: акцент — у готового. */
export function TodaySkeletonBody({ label }: { label?: string }) {
  const meet = shapeRows('meet', 2);
  return (
    <div className="sks-today-th" role={label ? 'status' : undefined} aria-label={label}>
      {wasEmpty() ? <EmptySkeleton btn={182} /> : (
        <>
          {meet.length > 0 && (
            <div className="sks-tt-field">
              <div className="sks-tt-h"><Skeleton width={180} height={24} /></div>
              <div className="sks-tt-meets">{meet.map((h, i) => (
                <div key={i} className="sks-tt-tile sks-tt-tile--sess" style={{ minHeight: h }}><Skeleton width={72} height={28} /><Skeleton width="48%" height={16} /></div>
              ))}</div>
            </div>
          )}
          <Group rows={shapeRows('group1', 1)} alert />
          <Group rows={shapeRows('group2', 3)} />
        </>
      )}
    </div>
  );
}
