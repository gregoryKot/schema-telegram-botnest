import type { TodayCounts } from './therapistTodayModel';
import { countItems } from './therapistTodayView';

/** Счётчики «Сегодня» строкой: число serif и подпись, нули не пишутся; телефон — «из 3 активны», «внимание». */
export function TherapistTodayCounters({ counts }: { counts: TodayCounts }) {
  const items = countItems(counts);
  if (items.length === 0) return null;
  return (
    <div className="tt-counts">
      {items.map(it => (
        <span key={it.key} className={it.warn ? 'tt-count-warn' : undefined}>
          <b>{it.num}</b> {it.short ? <><span className="tt-long">{it.text}</span><span className="tt-short">{it.short}</span></> : it.text}{!it.warn && <span className="tt-long"> сегодня</span>}
        </span>
      ))}
    </div>
  );
}
