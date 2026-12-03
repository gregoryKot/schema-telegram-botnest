import type { TherapyClientSummary } from '../../api';
import { upcomingSession } from '../../../../shared/src/therapy/upcomingSession';
import { ClientMeetings } from './ClientMeetings';
import { meetingsEmpty } from './clientMeetingsModel';
import { sessionRelative } from './sessionRelative';
import { clientNextSession } from './clientHeaderMeta';
import type { ClientDetail } from './clientSheetTypes';
import '../../styles/client-head-meeting.css';

interface Props { client: TherapyClientSummary; detail: ClientDetail; editing: boolean; onEdit: () => void }

/** Eyebrow шапки: «Встреча · Сб, 5 дек, 07:00 · послезавтра» и тихая ссылка «Изменить». Встречи нет — «Встречи не настроены ·
 *  Указать» (сразу открывает дату сессии) или, если заданы только дни/начало, просто «Встречи» — без выдуманной даты. */
export function ClientHeaderMeeting({ client, detail, editing, onEdit }: Props) {
  const at = upcomingSession(client.nextSession, client.meetingDays);
  const empty = meetingsEmpty(client);
  const rel = at ? sessionRelative(at) : '';
  const label = clientNextSession(client) ?? '';
  const open = () => {
    if (empty) { detail.setLocalNextSession(''); detail.setEditingNextSession(true); }
    onEdit();
  };
  return (
    <div className="ds-eyebrow tk-eyebrow">
      <span>{empty ? 'Встречи не настроены' : label ? `Встреча · ${label}` : 'Встречи'}</span>
      <span className="tk-eyebrow-tail">{rel && <span className="tk-eyebrow-rel">{rel}</span>}{!editing && <button type="button" className="ds-link tk-eyebrow-link" onClick={open}>{empty ? 'Указать' : 'Изменить'}</button>}</span>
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
