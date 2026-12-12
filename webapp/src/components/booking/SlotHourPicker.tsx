import { useMemo, useState, type ComponentType, type ReactNode } from 'react';
import type { BookingSlot } from '../../api';
import { localTimeLabel } from '../../../../shared/src/booking/clientTimeZone';
import { groupByLocalHour } from '../../../../shared/src/booking/slotHours';

export type PickChip = ComponentType<{ active: boolean; onClick: () => void; children: ReactNode }>;

interface Props {
  daySlots: BookingSlot[];
  tz: string;
  slot: BookingSlot | null;
  Pick: PickChip;
  rowClass: string;
  onPick: (slot: BookingSlot) => void;
}

/** Время дня часами: при шаге 15 плоский ряд из ~33 кнопок нечитаем, поэтому тап по часу раскрывает его минуты.
 * Час с одним слотом (шаг 60) выбирается сразу — путь клиента не длиннее, чем без часов. */
export function SlotHourPicker({ daySlots, tz, slot, Pick, rowClass, onPick }: Props) {
  const hours = useMemo(() => groupByLocalHour(daySlots, tz), [daySlots, tz]);
  const [openKey, setOpenKey] = useState<string | null>(null);
  const open = hours.find((h) => h.key === openKey && h.slots.length > 1);
  return (
    <>
      <div className={rowClass}>
        {hours.map((h) => {
          const only = h.slots.length === 1 ? h.slots[0] : null;
          const holdsPick = h.slots.some((s) => s.startsAt === slot?.startsAt);
          return (
            <Pick key={h.key} active={holdsPick || openKey === h.key} onClick={() => {
              if (only) { setOpenKey(null); onPick(only); return; }
              setOpenKey(openKey === h.key ? null : h.key);
            }}>
              {only ? localTimeLabel(only.startsAt, tz) : `${h.hour} ч`}
            </Pick>
          );
        })}
      </div>
      {open && (
        <div className={`${rowClass} u-mt8`}>
          {open.slots.map((s) => (
            <Pick key={s.startsAt} active={slot?.startsAt === s.startsAt} onClick={() => onPick(s)}>
              {localTimeLabel(s.startsAt, tz)}
            </Pick>
          ))}
        </div>
      )}
    </>
  );
}
