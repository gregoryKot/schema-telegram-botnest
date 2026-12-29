import { useState } from 'react';
import { HistoryConfirmDialog } from '../HistoryConfirmDialog';
import { trackPath } from './usePathStep';
import { useReportedData } from '../../hooks/useAsyncData';
import { useTr } from '../../utils/addressForm';
import { api, reportClientError, type UserSettings } from '../../api';
import { notifyChannelOf } from '../../../../shared/src/settings/notifyReach';
import { remindersOn, remindersPatch } from '../../../../shared/src/settings/notifyToggles';

const loadSettings = (): Promise<UserSettings | null> => api.getSettings();

/** «Дальше самостоятельно · выключить напоминания» — и тут же включить обратно. */
export function PlanReminders() {
  const { data, setData } = useReportedData('planReminders', loadSettings, null);
  const [changed, setChanged] = useState<'off' | 'failed' | null>(null);
  const toggle = async (on: boolean) => {
    try {
      await api.updateSettings(remindersPatch(on));
    } catch (error) {
      reportClientError({ message: 'plan reminders toggle failed', section: 'hardDayPlan', error });
      setChanged('failed');
      return;
    }
    if (!on) trackPath('plan_reminders_off');
    setData((s) => s && { ...s, ...remindersPatch(on) });
    setChanged(on ? null : 'off');
  };
  const reachable = !!data && remindersOn(data) && !!notifyChannelOf(data);
  return (
    <>
      {changed === 'off' && (
        <p className="pt-note pt-status" role="status">
          Напоминания выключены. <button type="button" className="ds-link pt-link" onClick={() => { void toggle(true); }}>Включить снова</button>
        </p>
      )}
      {changed !== 'off' && reachable && (
        <button type="button" className="ds-link pt-link" onClick={() => { void toggle(false); }}>Дальше самостоятельно · выключить напоминания</button>
      )}
      {changed === 'failed' && <p className="pt-note pt-status" role="alert">Не удалось изменить напоминания.</p>}
    </>
  );
}

/** «Удалить план» с подтверждением: лист остаётся, шаг считается заново. */
export function PlanRemove({ onRemoved }: { onRemoved: () => void }) {
  const tr = useTr();
  const [asking, setAsking] = useState(false);
  const [failed, setFailed] = useState(false);
  const run = async () => {
    setFailed(false);
    try {
      await api.deleteHardDayPlan();
    } catch (error) {
      reportClientError({ message: 'hard day plan delete failed', section: 'hardDayPlan', error });
      setFailed(true);
      return false;
    }
    trackPath('plan_deleted');
    onRemoved();
    return true;
  };
  return (
    <>
      <button type="button" className="ds-link ds-link--danger pt-link" onClick={() => setAsking(true)}>Удалить план</button>
      {asking && (
        <HistoryConfirmDialog
          danger
          title="Удалить план?"
          message="Он удалится насовсем."
          confirmLabel="Удалить"
          busyLabel="Удаляю…"
          error={failed ? tr('Не удалось удалить. Проверь связь и попробуй ещё раз.', 'Не удалось удалить. Проверьте связь и попробуйте ещё раз.') : undefined}
          run={run}
          onCancel={() => setAsking(false)}
        />
      )}
    </>
  );
}
