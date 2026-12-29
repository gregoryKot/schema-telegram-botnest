import { useEffect, useState } from 'react';
import type { UserSettings } from '../../../../shared/src/apiTypes';
import { notifyChannelOf } from '../../../../shared/src/settings/notifyReach';
import { useTr } from '../../utils/addressForm';
import { usePushDevice } from '../../push/usePushDevice';
import { pushNoticeText } from '../../push/pushNoticeText';
import { markSheetOpen, useOtherSheetOpen } from '../../hooks/openSheets';
import { reminderHintCopy } from './reminderHintCopy'; import { markReminderHintSeen } from './reminderHintSeen';
import '../../styles/sheet-tasks.css';

const noop = () => {};

/** Подсказка первого входа: дойдёт ли вечернее напоминание и куда. Не лист — карточка снизу. */
export function ReminderHint({ settings, onClose }: { settings: UserSettings; onClose: () => void }) {
  const tr = useTr();
  const [asked, setAsked] = useState(false);
  const channel = notifyChannelOf(settings);
  const push = usePushDevice(channel, noop);
  const covered = useOtherSheetOpen('reminder-hint');
  // Отметка «слой открыт» прячет баннер куки: обе карточки стоят на одном месте внизу.
  useEffect(() => markSheetOpen('reminder-hint'), []);

  const close = () => { markReminderHintSeen(); onClose(); };
  // Подписка встала и пробное уведомление дошло — подсказка своё сказала.
  useEffect(() => {
    if (asked && push.state === 'on' && !push.notice) { markReminderHintSeen(); onClose(); }
  }, [asked, push.state, push.notice, onClose]);

  // Без канала ждём состояние уведомлений: иначе текст сменится на глазах.
  if (covered || (channel === null && push.state === null)) return null;
  const copy = reminderHintCopy(tr, settings.notifyLocalHour, channel, push.state);
  return (
    <div className="cookie-banner-wrap">
      <div className="light-lock reminder-hint" role="status">
        <div className="cookie-title">Вечернее напоминание</div>
        <p className="cookie-text">{copy.text}</p>
        {push.notice && <p className="cookie-text reminder-hint-warn">{pushNoticeText(push.notice, tr)}</p>}
        <div className="sk-dialog-actions">
          <button type="button" className={copy.canEnable ? 'ds-btn ds-btn--secondary' : 'ds-btn'} onClick={close}>{copy.canEnable ? 'Не сейчас' : 'Хорошо'}</button>
          {copy.canEnable && <button type="button" className="ds-btn" disabled={push.busy} onClick={() => { setAsked(true); push.toggle(); }}>Включить уведомления</button>}
        </div>
      </div>
    </div>
  );
}
