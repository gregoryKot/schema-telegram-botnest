import { useMemo } from 'react';
import type { BookingSlot } from '../../api';
import { trackGoalOnce } from '../../lib/metrika';
import { TimeZonePicker } from './TimeZonePicker';
import { edgeFadeMask, useStripEdges } from '../history/dayStrip';
import { Chip } from './Chip';
import { SlotTimeGrid, type PickChip } from './SlotTimeGrid';
import { SignChip } from '../paper/SignChip';
import { VY, type Tr } from './slotsCopy';
import { fieldLabel as labelSt } from './fieldLabelStyle';
import {
  groupByLocalDay, localDayLabel, localTimeLabel, timeZoneCaption, mskHintLabel,
} from '../../../../shared/src/booking/clientTimeZone';

interface Props {
  slots: BookingSlot[];
  tz: string;
  onTzChange: (tz: string) => void;
  day: string;
  onDayChange: (day: string) => void;
  slot: BookingSlot | null;
  onSlotChange: (slot: BookingSlot) => void;
  /** Обращение: визитка публичная — «вы» (по умолчанию); в приложении — useTr() пользователя. */
  tr?: Tr;
  /** Лист записи в приложении (b24): чипы бумаги с галочкой (SignChip), лента дней — класс cbk-days. Визитка — без него. */
  paper?: boolean;
}

const PaperChip: PickChip = function PaperChip({ active, onClick, children }) {
  return <SignChip className="cbk-chip" label={children} on={active} onToggle={onClick} />;
}

/** Дни + время слотов, в зоне посетителя — вынесено из BookingPicker (правило №10). */
export function BookingSlotsSection({ slots, tz, onTzChange, day, onDayChange, slot, onSlotChange, tr = VY, paper }: Props) {
  const Pick = paper ? PaperChip : Chip;
  const days = useMemo(() => groupByLocalDay(slots, tz), [slots, tz]);
  const dayList = [...days.keys()];
  const { ref: strip, edges, measure } = useStripEdges(dayList.length);
  const fade = paper ? undefined : edgeFadeMask(edges);

  return (
    <>
      <div>
        <div style={labelSt}>{tr('Выбери день', 'Выберите день')}</div>
        <div ref={strip} onScroll={paper ? undefined : measure} className={paper ? 'cbk-days' : 'pa-chips-line'}
          style={paper ? undefined : { flexWrap: 'nowrap', overflowX: 'auto', overflowY: 'hidden', WebkitOverflowScrolling: 'touch', maskImage: fade, WebkitMaskImage: fade }}>
          {dayList.map((k) => (
            <Pick key={k} active={k === day} onClick={() => {
              trackGoalOnce('booking_start');
              trackGoalOnce('booking_day');
              onDayChange(k);
            }}>
              {localDayLabel(days.get(k)![0].startsAt, tz)}
            </Pick>
          ))}
        </div>
      </div>

      <div>
        <div style={labelSt}>Время</div>
        <p style={{ fontSize: '0.75rem', color: 'var(--text-faint)', margin: '0 0 8px' }}>
          {timeZoneCaption(tz, undefined, tr('твоему', 'вашему'))} <TimeZonePicker tz={tz} onChange={onTzChange} tr={tr} />
        </p>
        <SlotTimeGrid daySlots={days.get(day) ?? []} tz={tz} slot={slot} Pick={Pick} gridClass={paper ? 'slot-grid--paper' : 'pa-chips-line'} onPick={(s) => {
          trackGoalOnce('booking_start');
          trackGoalOnce('booking_time', { tz });
          onSlotChange(s);
        }} />
        {slot && mskHintLabel(slot.startsAt, tz) && (
          <p style={{ fontSize: '0.75rem', color: 'var(--text-faint)', margin: '8px 0 0' }}>
            {localTimeLabel(slot.startsAt, tz)} {mskHintLabel(slot.startsAt, tz)}
          </p>
        )}
      </div>
    </>
  );
}
