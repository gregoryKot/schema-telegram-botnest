import type { TodayCounts } from './therapistTodayModel';
import { countItems } from './therapistTodayView';

/** Счётчики «Сегодня» строкой: число serif и подпись, нули не пишутся; «Отметились сегодня: 1 из 3»; телефон — «внимание». */
export function TherapistTodayCounters({ counts }: { counts: TodayCounts }) {
  const items = countItems(counts);
  if (items.length === 0) return null;
  return (
    <div className="tt-counts">
      {items.map(it => (
        <span key={it.key} className={it.warn ? 'tt-count-warn' : undefined}>
          {it.lead && <>{it.lead} </>}<b>{it.num}</b> {it.short ? <><span className="tt-long">{it.text}</span><span className="tt-short">{it.short}</span></> : it.text}{!it.warn && !it.lead && <span className="tt-long"> сегодня</span>}
        </span>
      ))}
    </div>
  );
}
