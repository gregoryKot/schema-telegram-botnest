import type { TherapyClientSummary } from '../../api';
import { upcomingSession } from '../../../../shared/src/therapy/upcomingSession';
import { ClientMeetings } from './ClientMeetings';
import { meetingEyebrow, meetingsEmpty } from './clientMeetingsModel';
import type { ClientDetail } from './clientSheetTypes';
import '../../styles/client-head-meeting.css';

interface Props { client: TherapyClientSummary; detail: ClientDetail; editing: boolean; onEdit: () => void }

/** Eyebrow шапки — «Сегодня в 18:00», он же кнопка редактора встреч; встречи нет — «Указать встречу» (совсем не
 *  настроены — сразу открывает дату сессии). */
export function ClientHeaderMeeting({ client, detail, editing, onEdit }: Props) {
  const at = upcomingSession(client.nextSession, client.meetingDays);
  const open = () => {
    if (meetingsEmpty(client)) { detail.setLocalNextSession(''); detail.setEditingNextSession(true); }
    onEdit();
  };
  return (
    <div className="ds-eyebrow tk-eyebrow">
      <button type="button" className="ds-link tk-eyebrow-link" aria-expanded={editing} onClick={open}>{at ? meetingEyebrow(at) : 'Указать встречу'}</button>
    </div>
  );
}

/** Редактор трёх полей под строкой шапки; «Готово» сворачивает. */
export function ClientMeetingEditor({ client, detail, onDone }: { client: TherapyClientSummary; detail: ClientDetail; onDone: () => void }) {
  return (
    <div className="tk-meet-editor">
      <ClientMeetings selectedClient={client} detail={detail} />
      <button type="button" className="ds-link tk-eyebrow-link" onClick={onDone}>Готово</button>
    </div>
  );
}
