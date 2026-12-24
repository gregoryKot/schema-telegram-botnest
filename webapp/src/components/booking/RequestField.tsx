import { BookingCrisisNote } from './BookingCrisisNote';
import { LimitedTextarea } from '../../../../shared/src/components/LimitedTextarea';
import { VY, requestHint, type Tr } from './slotsCopy';

/** Поле «Запрос» (необязательно) — общее для простой заявки (BookingForm) и слотов (BookingPicker); под ним кризисная карточка (правило №7). На /book не показывается: знакомому клиенту описывать проблему не нужно. Предел длины приходит от вызывающего: у двух ручек разные DTO (`BOOKING_MESSAGE_MAX` / `BOOKING_SLOT_MESSAGE_MAX`). ym-disable-keys: Вебвизор не пишет ввод — свободный текст клиента. */
export function RequestField({ value, onChange, labelStyle, max, minHeight = 84, tr = VY }: { value: string; onChange: (v: string) => void; labelStyle: React.CSSProperties; max: number; minHeight?: number; tr?: Tr }) {
  return (
    <div className="bk-field">
      <label style={labelStyle} htmlFor="bp-message">Запрос <span style={{ fontWeight: 400, textTransform: 'none', letterSpacing: 0 }}>(необязательно)</span></label>
      <div className="bk-field-body"><LimitedTextarea id="bp-message" className="ym-disable-keys ds-textarea" style={{ resize: 'var(--ta-resize)' as React.CSSProperties['resize'], minHeight }} placeholder={tr('С чем хочешь разобраться', 'С чем хотите разобраться')} aria-describedby="bp-message-hint" value={value} onChange={(e) => onChange(e.target.value)} max={max} />
        <div id="bp-message-hint" style={{ fontSize: '0.8125rem', lineHeight: 1.4, color: 'var(--text-sub)', marginTop: 6 }}>{requestHint(tr)}</div>
        <BookingCrisisNote text={value} /></div>
    </div>
  );
}
