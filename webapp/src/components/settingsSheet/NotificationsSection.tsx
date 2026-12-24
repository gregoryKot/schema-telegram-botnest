import type { UserSettings } from '../../api';
import { botHandle } from '../../utils/botConfig';
import { useTr } from '../../utils/addressForm';
import { SSection, SRow, Toggle, ChevronVal } from './ui';
import type { SubView } from './SubViews';
import { SettingsInfoHelp } from './SettingsInfoHelp';
import { NotifyScheduleRows } from './NotifyScheduleRows';
import { PushDeviceRow } from './PushDeviceRow';
import { usePushDevice } from '../../push/usePushDevice';
import { notifyChannelHint, notifyChannelOf, notifyUnreachableCopy } from '../../../../shared/src/settings/notifyReach';
import { remindersOn, remindersPatch, summaryOn, weeklyRepeatOn } from '../../../../shared/src/settings/notifyToggles';
import { formatMoment } from '../../../../shared/src/utils/dateText';
interface Props {
  settings: UserSettings;
  tzLabel: string;
  patch: (update: Partial<UserSettings>) => Promise<unknown>;
  openSubView: (v: SubView) => void;
  leaveTo: (path: '/account' | '/install') => void; // закрыть лист и уйти: привязать Telegram / установить приложение
  reloadSettings: () => Promise<void>; // после включения пушей на устройстве меняется notifyChannel
}

// «Уведомления»: канал — веб-пуш или Telegram (shared/src/settings/notifyReach.ts), без канала — причина и
// два пути (QA 2026-11, З5); тумблеры — shared/src/settings/notifyToggles.ts. «Часовой пояс» — вне ветки
// уведомлений: он считает и «сегодня» заданий (TherapyTasksService.getTasks → notifyTimezone).
export function NotificationsSection({ settings, tzLabel, patch, openSubView, leaveTo, reloadSettings }: Props) {
  const tr = useTr();
  const channel = notifyChannelOf(settings);
  const push = usePushDevice(channel, reloadSettings);
  const [reminders, summary] = [remindersOn(settings), summaryOn(settings)];
  const weeklyRepeat = weeklyRepeatOn(settings);
  const unreachable = notifyUnreachableCopy(tr, push.state !== 'unsupported');
  return (
    <SSection id="s-notifications" label="Уведомления" hint={notifyChannelHint(channel, botHandle)}
      help={<SettingsInfoHelp infoKey="notify" />}>
      {settings.notifyPausedUntil && new Date(settings.notifyPausedUntil) > new Date() && (
        <div className="st-pause">
          <span className="st-text">
            Уведомления на паузе до {formatMoment(new Date(settings.notifyPausedUntil))}
          </span>
          <button className="ds-link" onClick={() => patch({ notifyPausedUntil: null } as Partial<UserSettings>)}>Возобновить</button>
        </div>
      )}
      <PushDeviceRow device={push} telegramLinked={settings.telegramLinked ?? channel === 'telegram'} onInstall={() => leaveTo('/install')} />
      {channel ? (<>
        <SRow title="Напоминания" sub="Заполнить трекер в выбранный час" right={<Toggle label="Напоминания" on={reminders} onClick={() => patch(remindersPatch(!reminders))} />} />
        <SRow title="Итоги дня" sub="Сводка и вехи после заполнения трекера" right={<Toggle label="Итоги дня" on={summary} onClick={() => patch({ notifySummaryEnabled: !summary })} />} />
        {settings.notifyEnabled && (
          <SRow title="Повторы недели" sub={tr('Раз в неделю: что чаще всего повторялось в твоих записях. Ведёт в «Карту себя»', 'Раз в неделю: что чаще всего повторялось в ваших записях. Ведёт в «Карту себя»')}
            right={<Toggle label="Повторы недели" on={weeklyRepeat} onClick={() => patch({ notifyWeeklyRepeatEnabled: !weeklyRepeat })} />} />
        )}
      </>) : (
        <div className="st-body-block" role="note">
          <p className="st-text">{unreachable.text}</p>
          <button type="button" className="ds-link st-act st-go" onClick={() => leaveTo('/account')}>{unreachable.linkButton}</button>
        </div>
      )}
      {(settings.telegramLinked || settings.adsConsent) && <SRow title="Рекламные сообщения" sub="Изредка в Telegram — о платных консультациях, с пометкой «Реклама». Выключено, пока не включено вручную" right={<Toggle label="Рекламные сообщения" on={settings.adsConsent === true} onClick={() => patch({ adsConsent: !settings.adsConsent })} />} />}
      {channel && (reminders || summary) && (
        <NotifyScheduleRows settings={settings} patch={patch} openSubView={openSubView} />
      )}
      <SRow title="Часовой пояс" sub="От него считается «сегодня» и час напоминаний" right={<ChevronVal text={tzLabel} />} opens="tz" onClick={() => openSubView('tz')} />
    </SSection>
  );
}
