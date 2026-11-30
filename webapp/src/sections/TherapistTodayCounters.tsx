import { countItems, type TodayCounts } from './therapistTodayModel';

/** Счётчики «Сегодня» строкой под приветствием (#1840, П2), как у «Всех клиентов»: число serif, подпись рядом.
 *  Цвет — только у «требует внимания». Не кнопки. */
export function TherapistTodayCounters({ counts }: { counts: TodayCounts }) {
  const items = countItems(counts);
  if (items.length === 0) return null;
  return (
    <div className="tt-counts">
      {items.map(it => (
        <span key={it.key} className={it.warn ? 'tt-count tt-count--warn' : 'tt-count'}>
          <b>{it.num}</b> {it.text}{it.tail && <span className="tt-count-tail">{it.tail}</span>}
        </span>
      ))}
    </div>
  );
}
