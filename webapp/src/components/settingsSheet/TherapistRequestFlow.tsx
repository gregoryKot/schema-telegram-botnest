import { useState, useId } from 'react';
import { api } from '../../api';
import { useTr } from '../../utils/addressForm';
import '../../styles/sheet-settings.css';
import { FieldError } from '../paper/FieldError';
import { LimitedTextarea } from '../../../../shared/src/components/LimitedTextarea';
import * as LIM from '../../../../shared/src/limits/textLimits';
import { humanizeThrown } from '../../../../shared/src/api/humanizeError';
import { THERAPIST_REQUEST_PENDING, rejectedRequestText, therapistRequestApprovedText } from '../../../../shared/src/therapy/therapistRequestCopy';
import { useSectionData } from './useSectionData';
import { SectionLoadState } from './SectionLoadState';
import { BecomeSteps } from './BecomeSteps';

// Заявка специалиста: шаги по статусу с сервера и форма с подписями — одна на настройки и лист «Специалистам».
// Тексты статусов общие с /account (therapistRequestCopy); сбой загрузки ≠ «заявки нет» (иначе форма и дубль заявки).
type TherapistReq = { status: string; rejectReason: string | null } | null;
const fetchRequest = () => api.getTherapistRequest();

export function TherapistRequestFlow({ quiet = false }: { quiet?: boolean }) {
  const tr = useTr();
  const [showReqForm, setShowReqForm] = useState(false);
  const [reqFullName, setReqFullName] = useState('');
  const [reqQual, setReqQual] = useState('');
  const [reqContacts, setReqContacts] = useState('');
  const [reqMsg, setReqMsg] = useState('');
  const [reqBusy, setReqBusy] = useState(false);
  const [reqError, setReqError] = useState('');
  const errorId = useId();

  const { data: therapistReq, setData: setTherapistReq, load } = useSectionData<TherapistReq>('therapist request', fetchRequest);

  async function submitTherapistRequest() {
    setReqError('');
    if (!reqFullName.trim() || !reqQual.trim() || !reqContacts.trim()) {
      setReqError(tr('Заполни ФИО, квалификацию и контакты', 'Заполните ФИО, квалификацию и контакты'));
      return;
    }
    setReqBusy(true);
    try {
      await api.submitTherapistRequest({ fullName: reqFullName.trim(), qualification: reqQual.trim(), contacts: reqContacts.trim(), message: reqMsg.trim() || undefined });
      setTherapistReq({ status: 'pending', rejectReason: null });
      setShowReqForm(false);
    } catch (e) { setReqError(humanizeThrown(e, 'Не удалось отправить заявку')); } // не «TypeError: Failed to fetch»
    finally { setReqBusy(false); }
  }

  // Ошибка привязана к незаполненному полю; ошибка отправки — к кнопке.
  const invalid = (value: string) => (reqError && !value.trim() ? { 'aria-invalid': true, 'aria-describedby': errorId } : {});
  const rejected = rejectedRequestText(therapistReq, tr);
  const closeForm = () => { setShowReqForm(false); setReqError(''); };
  return (
    therapistReq === undefined ? <SectionLoadState of="request" load={load} /> : (<>
      <BecomeSteps status={therapistReq?.status} />
      {rejected && <FieldError role="status">{rejected}</FieldError>}
      {therapistReq?.status === 'pending' ? (
        <div className="st-text">{THERAPIST_REQUEST_PENDING}</div>
      ) : therapistReq?.status === 'approved' ? (
        <div className="st-text st-text--ok">{therapistRequestApprovedText(tr)}</div>
      ) : !showReqForm ? (
        <button type="button" className={`ds-btn ds-btn--lg st-become-go${quiet ? ' ds-btn--secondary' : ''}`} onClick={() => setShowReqForm(true)}>
          Я психолог — подать заявку
        </button>
      ) : (
        <div className="st-form st-form--become">
          <label className="st-labeled"><span className="ds-label">ФИО</span>
            <input value={reqFullName} onChange={e => setReqFullName(e.target.value)} placeholder="Как в дипломе" {...invalid(reqFullName)} aria-label="ФИО" maxLength={LIM.THERAPIST_REQUEST_NAME_MAX} className="ds-input" /></label>
          <div className="st-labeled"><span className="ds-label" aria-hidden="true">Квалификация</span>
            <LimitedTextarea max={LIM.THERAPIST_REQUEST_QUAL_MAX} value={reqQual} onChange={e => setReqQual(e.target.value)} rows={3} placeholder="Образование, направление, опыт, сертификаты" aria-label="Квалификация" {...invalid(reqQual)} className="ds-textarea" /></div>
          <label className="st-labeled"><span className="ds-label">Контакты</span>
            <input value={reqContacts} onChange={e => setReqContacts(e.target.value)} placeholder="Сайт или @telegram" {...invalid(reqContacts)} aria-label="Контакты" maxLength={LIM.THERAPIST_REQUEST_CONTACTS_MAX} className="ds-input" /></label>
          <div className="st-labeled"><span className="ds-label" aria-hidden="true">Сообщение — необязательно</span>
            <LimitedTextarea max={LIM.THERAPIST_REQUEST_MESSAGE_MAX} value={reqMsg} onChange={e => setReqMsg(e.target.value)} rows={2} aria-label="Сообщение — необязательно" className="ds-textarea" /></div>
          {reqError && <div id={errorId} role="alert" className="st-err">{reqError}</div>}
          <div className="st-actions">
            <button className="ds-btn" disabled={reqBusy} onClick={submitTherapistRequest} aria-describedby={reqError ? errorId : undefined}>{reqBusy ? 'Отправляю…' : 'Отправить заявку'}</button>
            <button type="button" className="ds-link st-act" onClick={closeForm}>Отмена</button>
          </div>
        </div>
      )}
    </>)
  );
}
