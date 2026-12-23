import { api } from '../../api';
import { setScreenShare } from './screenShareMode';
import { CABINET_SCREEN_SHARE_ON_EVENT } from '../../../../shared/src/share/analytics';
/** Переключает «Показ экрана» (тумблер в меню и строка общего поиска); событие — только включение. */
export function toggleScreenShare(on: boolean): void {
  if (!on) api.trackEvent(CABINET_SCREEN_SHARE_ON_EVENT);
  setScreenShare(!on);
}
