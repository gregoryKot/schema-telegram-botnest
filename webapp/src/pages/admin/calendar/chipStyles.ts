// Цвет чипа по состоянию — общий источник для SlotChip и легенды в
// CalendarWeek (правило «одна механика — один компонент», легенда не
// копирует стили инлайном). Отдельный файл, не внутри SlotChip.tsx: файл,
// экспортирующий компонент, обязан экспортировать ТОЛЬКО компоненты
// (eslint react-refresh/only-export-components).
import type { CSSProperties } from 'react';
import type { AdminCalendarCellState } from '../../../api';

/**
 * `past` — чипу больше не про что говорить цветом состояния: слот уже
 * прошёл, «свободно»/«встреча» клиенту ничего не предлагают, а сетка —
 * инструмент про будущее. Booked остаётся в своём стиле и в прошлом — имя
 * клиента полезно как история дня; приглушение даёт только opacity
 * (SlotChip), не смена палитры.
 */
export function chipStyles(state: AdminCalendarCellState, past = false): CSSProperties {
  if (past && state !== 'booked') {
    return { background: 'transparent', border: '1px solid var(--line)', color: 'var(--text-muted)' };
  }
  switch (state) {
    case 'free':
      return { background: 'var(--ok-bg)', border: '1px solid transparent', color: 'var(--ok-ink)' };
    case 'extra':
      return { background: 'var(--ok-bg)', border: '1px dashed var(--line-control)', color: 'var(--ok-ink)' };
    case 'busy':
      return { background: 'var(--warn-bg)', border: '1px solid transparent', color: 'var(--warn-ink)' };
    case 'blocked':
      return { background: 'var(--surface-3)', border: '1px solid transparent', color: 'var(--text-muted)', textDecoration: 'line-through' };
    case 'booked':
      return { background: 'var(--accent)', border: '1px solid var(--accent)', color: 'var(--on-accent)' };
    case 'off':
      return { background: 'transparent', border: '1px dashed var(--line-control)', color: 'var(--text-muted)' };
  }
}
