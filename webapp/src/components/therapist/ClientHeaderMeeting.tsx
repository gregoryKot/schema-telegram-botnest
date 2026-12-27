import type { TherapyClientSummary } from '../../api';
import { upcomingSession } from '../../../../shared/src/therapy/upcomingSession';
import { ClientMeetings } from './ClientMeetings';
import { meetingsEmpty } from './clientMeetingsModel';
import { headerMeetingLabel } from './headerMeetingLabel';
import type { ClientDetail } from './clientSheetTypes';
import '../../styles/client-head-meeting.css';

interface Props { client: TherapyClientSummary; detail: ClientDetail; editing: boolean; onEdit: () => void }

/** Встреча рядом с именем — «Сегодня, 18:00», она же кнопка редактора встреч; встречи нет — «Указать встречу»
 *  (совсем не настроены — сразу открывает дату сессии). */
export function ClientHeaderMeeting({ client, detail, editing, onEdit }: Props) {
  const at = upcomingSession(client.nextSession, client.meetingDays);
  const open = () => {
    if (meetingsEmpty(client)) { detail.setLocalNextSession(''); detail.setEditingNextSession(true); }
    onEdit();
  };
  return (
    <button type="button" className="tk-when" aria-expanded={editing} onClick={open}>{at ? headerMeetingLabel(at) : 'Указать встречу'}</button>
  );
}

/** Редактор трёх полей под строкой шапки; «Готово» сворачивает. */
export function ClientMeetingEditor({ client, detail, onDone }: { client: TherapyClientSummary; detail: ClientDetail; onDone: () => void }) {
  return (
    <div className="tk-meet-editor">
      <ClientMeetings selectedClient={client} detail={detail} />
      <button type="button" className="ds-btn ds-btn--secondary tk-meet-done" onClick={onDone}>Готово</button>
    </div>
  );
}
