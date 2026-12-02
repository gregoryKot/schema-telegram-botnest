import type { TherapyClientSummary } from '../../api';
import { fmtDate, todayStr } from '../../utils/format'; import { DateField } from '../DateField';
import { utcCalendarDay } from '../../../../shared/src/utils/calendarDate'; import { upcomingSession } from '../../../../shared/src/therapy/upcomingSession';
import { SessionDateTimeFields } from '../../../../shared/src/therapy/SessionDateTimeFields';
import { sessionInputHint, sessionToSave, startDateHint } from '../../../../shared/src/therapy/sessionInput';
import { nextSessionLabel } from './clientSheetHelpers';
import type { ClientDetail } from './clientSheetTypes';
import { EditFormActions } from './EditFormActions';

interface Props { selectedClient: TherapyClientSummary; detail: ClientDetail }

/** Строки блока «Встречи» (ClientOverviewSidebar): ключ, значение и тихая ссылка одной строкой (#2047); незаполненное —
 *  тихо (tk-meet-none, --text-sub), без красного — «Не установлена» читалась тревогой. Правка — на месте строки. */
export function NextSessionCard({ selectedClient, detail }: Props) {
  const { editingNextSession, setEditingNextSession, localNextSession, setLocalNextSession, saveSessionInfo, sessionInfoSaving, sessionInfoError } = detail;
  const days = selectedClient.meetingDays ?? [];
  const upcoming = upcomingSession(selectedClient.nextSession, days);
  const hint = sessionInputHint(localNextSession);
  return (
    <div className="tk-meet-row">
      <span className="tk-meet-key">Следующая сессия</span>
      {editingNextSession ? (
        <div className="tk-edit-form">
          <SessionDateTimeFields className="ds-input" value={localNextSession} onChange={setLocalNextSession} renderDate={(d) => <DateField {...d} />} />
          <EditFormActions saving={sessionInfoSaving} error={sessionInfoError} hint={hint} onCancel={() => setEditingNextSession(false)}
            onSave={async () => { if (await saveSessionInfo({ nextSession: sessionToSave(localNextSession) })) setEditingNextSession(false); }} />
        </div>
      ) : (
        <div className="tk-start">
          <span className={upcoming ? 'tk-next' : 'tk-meet-none'}>{upcoming ? nextSessionLabel(upcoming) : 'Не установлена'}</span>
          <button className="ds-link" onClick={() => { setEditingNextSession(true); setLocalNextSession(upcoming ?? ''); }}>{upcoming ? 'Изменить →' : 'Указать →'}</button>
        </div>
      )}
    </div>
  );
}

/** «Начало терапии» с редактированием даты. */
export function StartDateCard({ selectedClient, detail }: Props) {
  const { editingStartDate, setEditingStartDate, localStartDate, setLocalStartDate, saveSessionInfo, sessionInfoSaving, sessionInfoError } = detail;
  const start = selectedClient.therapyStartDate;
  const hint = startDateHint(localStartDate);
  return (
    <div className="tk-meet-row">
      <span className="tk-meet-key">Начало терапии</span>
      {editingStartDate ? (
        <div className="tk-edit-form">
          <DateField label="Начало терапии" max={todayStr()} value={localStartDate} onChange={setLocalStartDate} />
          <EditFormActions saving={sessionInfoSaving} error={sessionInfoError} hint={hint} onCancel={() => setEditingStartDate(false)}
            onSave={async () => { if (await saveSessionInfo({ therapyStartDate: localStartDate || null })) setEditingStartDate(false); }} />
        </div>
      ) : (
        <div className="tk-start">
          <span>{start ? fmtDate(start) : <span className="tk-meet-none">Не указана</span>}</span>
          <button className="ds-link" onClick={() => { setEditingStartDate(true); setLocalStartDate(start ? utcCalendarDay(start) : ''); }}>{start ? 'Изменить →' : 'Указать →'}</button>
        </div>
      )}
    </div>
  );
}
