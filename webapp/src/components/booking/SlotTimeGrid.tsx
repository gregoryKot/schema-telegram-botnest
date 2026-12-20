import { useMemo, type ComponentType, type ReactNode } from 'react';
import type { BookingSlot } from '../../api';
import { localTimeLabel } from '../../../../shared/src/booking/clientTimeZone';
import { groupByDayPart, type DayPart } from '../../../../shared/src/booking/dayParts';

export type PickChip = ComponentType<{ active: boolean; onClick: () => void; children: ReactNode }>;

const PART_LABEL: Record<DayPart, string> = { morning: 'Утро', day: 'День', evening: 'Вечер' };

interface Props {
  daySlots: BookingSlot[];
  tz: string;
  slot: BookingSlot | null;
  Pick: PickChip;
  /** Класс сетки: визитка — чип на линии (pa-chips-line), лист в приложении — чипы бумаги. */
  gridClass: string;
  onPick: (slot: BookingSlot) => void;
}

/** Все времена дня одинаковыми кнопками «HH:MM» ровной сеткой, по частям дня в зоне посетителя. */
export function SlotTimeGrid({ daySlots, tz, slot, Pick, gridClass, onPick }: Props) {
  const groups = useMemo(() => groupByDayPart(daySlots, tz), [daySlots, tz]);
  return (
    <div className="slot-parts">
      {groups.map((g) => (
        <div key={g.part} role="group" aria-label={PART_LABEL[g.part]}>
          <div className="slot-part-label">{PART_LABEL[g.part]}</div>
          <div className={`slot-grid ${gridClass}`}>
            {g.slots.map((s) => (
              <Pick key={s.startsAt} active={slot?.startsAt === s.startsAt} onClick={() => onPick(s)}>
                {localTimeLabel(s.startsAt, tz)}
              </Pick>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
