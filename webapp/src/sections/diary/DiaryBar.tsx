import type { ReactNode } from 'react';
import { LineTabs } from '../../components/LineTabs';
import { Skeleton } from '../../components/Skeleton';
import type { DiaryFilter } from './diaryModel';

const FILTERS: { id: DiaryFilter; label: string }[] = [
  { id: 'all', label: 'Все' },
  { id: 'tracker', label: 'Трекер' },
  { id: 'case', label: 'Разборы' },
  { id: 'diary', label: 'Дневник' },
];

// Вкладки, под ними серия дней подряд: строка есть и при серии 0. «Поделиться» — справа в уже занятой
// строке, лента не подпрыгивает.
export function DiaryBar({ filter, counts, onFilter, loading, streak, share }: {
  /** Счётчики; null — не загружено (сбой, загрузка): «0» читался бы «записей нет». */
  filter: DiaryFilter; counts: Record<DiaryFilter, number | null> | null; onFilter: (f: DiaryFilter) => void; loading: boolean; streak: string | null; share?: ReactNode;
}) {
  const [days, calm] = streak?.split('. ') ?? [];
  return (
    <div className="cd-bar">
      <LineTabs tabs={FILTERS.map(f => ({ ...f, count: loading ? 'wait' as const : counts?.[f.id] }))} value={filter} onPick={onFilter} label="Тип записей" look="scroll" />
      <div className="cd-bar-meta">{loading ? <Skeleton width={230} height={13} /> : streak && <p className="cd-streak">{share ? <>{days}<span className="cd-streak-calm">. {calm}</span></> : streak}</p>}</div>{share}
    </div>
  );
}
