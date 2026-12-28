import { Fragment } from 'react';
import type { DiaryType } from '../../types';
import { EntryRow } from './EntryRow';
import { DayHead } from './DayHead';
import { entryKey, type AnyEntry } from './diaryModel';
import { splitDay } from './dayModel';
import { monthBreakLabel } from './monthBreak';
import type { PatternTarget } from '../schemas/patternRoute';

// Лента, сгруппированная по дням: строка даты (DayHead — дата и трекер дня полосками), под ней
// карточки записей; на компьютере дата — колонкой слева (client-diary.css). День только с трекером —
// одна строка даты без карточек.
export function DiaryTimeline({ groups, onDelete, onOpenTrackerHistory, onOpenPattern }: {
  groups: { dateKey: string; items: AnyEntry[] }[];
  onDelete: (type: DiaryType, id: number) => Promise<void>;
  /** Тап по трекеру дня; без него строка не нажимается (лист «Дневники» из практик). */
  onOpenTrackerHistory?: (date: string) => void;
  /** Переход из раскрытой записи к карточке схемы или режима. */
  onOpenPattern?: (t: PatternTarget) => void;
}) {
  return (
    <div className="cd-timeline">
      {groups.map(({ dateKey, items }, i) => {
        const { tracker, entries } = splitDay(items);
        const month = monthBreakLabel(dateKey, i > 0 ? groups[i - 1].dateKey : null);
        return (
          <Fragment key={dateKey}>
          {month && <div className="ds-label cd-month">{month}</div>}
          <section className={entries.length ? 'cd-day' : 'cd-day cd-day--bare'}>
            <DayHead dateKey={dateKey} tracker={tracker} onOpenTracker={onOpenTrackerHistory} />
            {entries.length > 0 && <div className="cd-day-items">
              {entries.map(item => <EntryRow key={entryKey(item)} item={item} onDelete={onDelete} onOpenPattern={onOpenPattern} />)}
            </div>}
          </section>
          </Fragment>
        );
      })}
    </div>
  );
}
