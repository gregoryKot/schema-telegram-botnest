import { Skeleton } from '../Skeleton';
import '../../styles/shell-skeletons.css';

/** Плитка клиента: буква-знак, имя и строка «когда встреча» — как ClientCard. */
const ClientTile = ({ w }: { w: string }) => (
  <div className="sks-tt-tile sks-tt-tile--client">
    <Skeleton width={46} height={46} radius="50%" />
    <div className="sks-col"><Skeleton width="38%" height={14} /><Skeleton width={w} height={13} /></div>
  </div>
);

/** Группа плиток «Требуют внимания» / «Остальные клиенты»: подпись капсом и плитки сеткой. */
const Group = ({ widths }: { widths: string[] }) => (
  <div className="sks-tt-block sks-tt-group">
    <Skeleton width={150} height={12} />
    <div className="sks-tt-tiles">{widths.map((w, i) => <ClientTile key={i} w={w} />)}</div>
  </div>
);

/** Силуэт «Сегодня» терапевта по форме экрана: строка «N сессий сегодня», «Сессии сегодня» плитками
 *  «время + имя», группы плиток клиентов. Одно на загрузку раздела (Suspense оболочки) и на загрузку клиентов самим экраном — под шапкой. */
export function TodaySkeletonBody({ label }: { label?: string }) {
  return (
    <div className="sks-today-th" role={label ? 'status' : undefined} aria-label={label}>
      <Skeleton width={140} height={16} />
      <div className="sks-tt-block">
        <Skeleton width={210} height={28} radius={10} />
        <div className="sks-tt-tiles">
          {[0, 1].map((i) => (
            <div key={i} className="sks-tt-tile sks-tt-tile--sess"><Skeleton width={70} height={30} /><Skeleton width={`${46 - i * 12}%`} height={20} /></div>
          ))}
        </div>
      </div>
      <Group widths={['62%']} />
      <Group widths={['56%', '48%']} />
    </div>
  );
}
