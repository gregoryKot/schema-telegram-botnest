// Состояние клиента → оттенок его плитки (клиенты, «Сегодня», карточка клиента): цвет несёт состояние,
// слова на плитке не нужны. Порядок признаков: без приложения → требует внимания → встреча сегодня → в ритме.
import type { TherapyClientSummary } from '../../api';
import { isVirtualClient } from '../../../../shared/src/therapy/clientSheetHelpers';
import { hasSessionToday, needsAttention } from '../../sections/therapistTodayModel';

export type ClientState = 'attention' | 'today' | 'rhythm' | 'offline';

/** Роза — молчит, небо — встреча сегодня, мох — отмечается, тёплая солома — без приложения. */
export const CLIENT_STATE_HUE: Readonly<Record<ClientState, number>> = { attention: 25, today: 240, rhythm: 145, offline: 85 };

/** Подписи легенды — в том же порядке, что плитки в списке. */
export const CLIENT_STATE_LEGEND: readonly { state: ClientState; label: string }[] = [
  { state: 'attention', label: 'требует внимания' },
  { state: 'today', label: 'встреча сегодня' },
  { state: 'rhythm', label: 'в ритме' },
  { state: 'offline', label: 'без приложения' },
];

export function clientState(c: TherapyClientSummary): ClientState {
  if (isVirtualClient(c)) return 'offline';
  if (needsAttention(c)) return 'attention';
  return hasSessionToday(c) ? 'today' : 'rhythm';
}

export const clientStateHue = (c: TherapyClientSummary): number => CLIENT_STATE_HUE[clientState(c)];
