import { Skeleton } from '../Skeleton';
import { ClientTilesSkeleton } from './ClientTilesSkeleton';

/** Группа плиток «Требуют внимания» / «Остальные клиенты». */
const Group = ({ widths }: { widths: string[] }) => (
  <div className="sks-tt-block">
    <Skeleton width={180} height={20} />
    <ClientTilesSkeleton widths={widths} />
  </div>
);

/** Силуэт «Сегодня» терапевта по форме экрана: строка «N сессий сегодня», поле «Сессии сегодня» с плитками
 *  «время + имя», группы плиток клиентов. Одно на загрузку раздела (Suspense оболочки) и на загрузку клиентов самим экраном — под шапкой. */
export function TodaySkeletonBody({ label }: { label?: string }) {
  return (
    <div className="sks-today-th" role={label ? 'status' : undefined} aria-label={label}>
      <Skeleton width={140} height={16} />
      <div className="sks-tt-field">
        <Skeleton width={180} height={24} />
        <div className="sks-tt-tiles">
          {['62%', '48%', '56%'].map((w) => (
            <div key={w} className="sks-tt-tile sks-tt-tile--sess"><Skeleton width={72} height={32} /><Skeleton width={w} height={16} /></div>
          ))}
        </div>
      </div>
      <Group widths={['62%']} />
      <Group widths={['56%', '48%', '52%']} />
    </div>
  );
}
