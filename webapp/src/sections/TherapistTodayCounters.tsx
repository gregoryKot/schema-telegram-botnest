import type { TodayCounts } from './therapistTodayModel';
import { pluralRu } from '../../../shared/src/utils/pluralRu';

/** Счётчики «Сегодня» одной строкой: число serif и подпись; цвет — только у «внимания» больше нуля.
 *  На телефоне подписи короче: «сессия», «из 3 активны», «внимание». */
export function TherapistTodayCounters({ counts }: { counts: TodayCounts }) {
  const { sessions, active, total, attention } = counts;
  return (
    <div className="tt-counts">
      <span><b>{sessions}</b> {pluralRu(sessions, 'сессия', 'сессии', 'сессий')}<span className="tt-long"> сегодня</span></span>
      <span><b>{active}</b> из {total} активны<span className="tt-long"> сегодня</span></span>
      <span className={attention > 0 ? 'tt-count-warn' : undefined}>
        <b>{attention}</b> <span className="tt-long">{pluralRu(attention, 'требует', 'требуют', 'требуют')} внимания</span>
        <span className="tt-short">внимание</span>
      </span>
    </div>
  );
}
