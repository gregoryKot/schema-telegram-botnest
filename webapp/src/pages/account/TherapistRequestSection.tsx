import { useState } from 'react';
import { api } from '../../api';
import { Talk } from '../../components/art/PaperArtSigns';
import { GroupSkeleton } from './GroupSkeleton';
import { useMyTherapistRequest } from './useMyTherapistRequest';
import { SectionLoadState } from '../../components/settingsSheet/SectionLoadState';
import { useTr } from '../../utils/addressForm';
import { LimitedTextarea } from '../../../../shared/src/components/LimitedTextarea';
import * as LIM from '../../../../shared/src/limits/textLimits';
import { humanizeThrown } from '../../../../shared/src/api/humanizeError';
import { FieldError } from '../../components/paper/FieldError';
import { THERAPIST_REQUEST_PENDING, rejectedRequestText, therapistRequestApprovedText } from '../../../../shared/src/therapy/therapistRequestCopy';

// Секция «Роль психолога» (заявка терапевта), плоская группа /account (b27).
// Запросы — через api-слой: перевыпуск сессии на 401 и сброс кеша GET по карте инвалидации.
export function TherapistRequestSection() {
  const tr = useTr(); const { req, setReq, load } = useMyTherapistRequest();
  const [open, setOpen] = useState(false);
  const [fullName, setFullName] = useState('');
  const [qualification, setQualification] = useState('');
  const [contacts, setContacts] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  if (req === undefined) return load.failed ? <section className="aa-group aa-role"><SectionLoadState of="request" load={load} /></section> : <GroupSkeleton />;

  const submit = async () => {
    setErr(null);
    if (!fullName.trim() || !qualification.trim() || !contacts.trim()) {
      setErr(tr('Заполни ФИО, квалификацию и контакты', 'Заполните ФИО, квалификацию и контакты'));
      return;
    }
    setBusy(true);
    try {
      await api.submitTherapistRequest({
        fullName: fullName.trim(),
        qualification: qualification.trim(),
        contacts: contacts.trim(),
        message: message.trim() || undefined,
      });
      setReq({ id: 0, status: 'pending', rejectReason: null });
      setOpen(false);
    } catch (e) {
      setErr(humanizeThrown(e, 'Не удалось отправить заявку'));
    } finally {
      setBusy(false);
    }
  };

  const rejected = rejectedRequestText(req, tr);
  return (
    <section className="aa-group aa-role">
      <div className="aa-group-head"><div className="ds-label aa-role-label">Роль психолога</div><Talk size="row" /></div>
      {/* Отказ — листом FieldError (ревью b27), как в настройках (BecomeTherapistSection); текст — общий. */}
      {rejected && <FieldError role="status">{rejected}</FieldError>}
      {req?.status === 'pending' ? (
        <div className="aa-role-note">{THERAPIST_REQUEST_PENDING}</div>
      ) : req?.status === 'approved' ? (
        <div className="aa-role-note">
          {therapistRequestApprovedText(tr)}
        </div>
      ) : !open ? (
        <>
          <div className="ds-h3">{tr('Ведёшь клиентов? Открой кабинет терапевта', 'Ведёте клиентов? Откройте кабинет терапевта')}</div>
          <button onClick={() => setOpen(true)} className="ds-btn ds-btn--secondary">
            Я психолог — подать заявку
          </button>
        </>
      ) : (
        <div className="aa-role-form">
          <input aria-label="ФИО" value={fullName} onChange={e => setFullName(e.target.value)} placeholder="ФИО" maxLength={LIM.THERAPIST_REQUEST_NAME_MAX} className="ds-input" />
          <LimitedTextarea aria-label="Квалификация" max={LIM.THERAPIST_REQUEST_QUAL_MAX} value={qualification} onChange={e => setQualification(e.target.value)} rows={3}
            placeholder="Квалификация: образование, направление, опыт, сертификаты" className="ds-textarea" />
          <input aria-label="Контакты" value={contacts} onChange={e => setContacts(e.target.value)} placeholder="Контакты: сайт, @telegram" maxLength={LIM.THERAPIST_REQUEST_CONTACTS_MAX} className="ds-input" />
          <LimitedTextarea aria-label="Сообщение админу" max={LIM.THERAPIST_REQUEST_MESSAGE_MAX} value={message} onChange={e => setMessage(e.target.value)} rows={2}
            placeholder="Сообщение админу (необязательно)" className="ds-textarea" />
          <div className="aa-actions">
            <button disabled={busy} onClick={submit} className="ds-btn ds-btn--secondary" aria-busy={busy || undefined}>{busy ? 'Отправляю…' : 'Отправить заявку'}</button>
            <button disabled={busy} onClick={() => setOpen(false)} className="ds-link aa-quiet">Отмена</button>
          </div>
          {err && <FieldError>{err}</FieldError>}
        </div>
      )}
    </section>
  );
}
