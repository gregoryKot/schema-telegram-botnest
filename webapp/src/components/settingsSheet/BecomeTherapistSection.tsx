import { useState, useEffect } from 'react';
import { api } from '../../api';
import { useTr } from '../../utils/addressForm';
import { SSection } from './ui';
import { FieldError } from '../paper/FieldError';
import { LimitedTextarea } from '../../../../shared/src/components/LimitedTextarea';
import * as LIM from '../../../../shared/src/limits/textLimits';
import { humanizeThrown } from '../../../../shared/src/api/humanizeError';
import { THERAPIST_REQUEST_PENDING, rejectedRequestText, therapistRequestApprovedText } from '../../../../shared/src/therapy/therapistRequestCopy';
import { useSectionLoadFailure } from './useSectionLoadFailure';
import { SectionLoadState } from './SectionLoadState';
import { BecomeSteps } from './BecomeSteps';

// Лист «Стать специалистом»: шаги заявки по статусу с сервера, форма с подписями. Тексты статусов —
// общие с /account (therapistRequestCopy); сбой загрузки ≠ «заявки нет» (иначе форма и дубль заявки).
export function BecomeTherapistSection() {
  const tr = useTr();
  const [therapistReq, setTherapistReq] = useState<{ status: string; rejectReason: string | null } | null | undefined>(undefined);
  const [showReqForm, setShowReqForm] = useState(false);
  const [reqFullName, setReqFullName] = useState('');
  const [reqQual, setReqQual] = useState('');
  const [reqContacts, setReqContacts] = useState('');
  const [reqMsg, setReqMsg] = useState('');
  const [reqBusy, setReqBusy] = useState(false);
  const [reqError, setReqError] = useState('');

  const load = useSectionLoadFailure('therapist request');

  useEffect(() => {
    api.getTherapistRequest().then(r => setTherapistReq(r)).catch(load.fail);
  }, [load.fail, load.attempt]);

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

  const rejected = rejectedRequestText(therapistReq, tr);
  const closeForm = () => { setShowReqForm(false); setReqError(''); };
  return (
    <SSection id="s-specialist" label="Стать специалистом">
      <div className="st-body-block">
        <p className="st-text st-text--lead">
          {tr('Если ты практикующий специалист — подай заявку. Администратор проверит квалификацию и откроет кабинет: карточки клиентов, концептуализация, задания.',
            'Если вы практикующий специалист — подайте заявку. Администратор проверит квалификацию и откроет кабинет: карточки клиентов, концептуализация, задания.')}
        </p>
        {therapistReq === undefined ? <SectionLoadState of="request" load={load} /> : (<>
          <BecomeSteps status={therapistReq?.status} />
          {rejected && <FieldError role="status">{rejected}</FieldError>}
          {therapistReq?.status === 'pending' ? (
            <div className="st-text">{THERAPIST_REQUEST_PENDING}</div>
          ) : therapistReq?.status === 'approved' ? (
            <div className="st-text st-text--ok">{therapistRequestApprovedText(tr)}</div>
          ) : !showReqForm ? (
            <button type="button" className="ds-btn st-become-go" onClick={() => setShowReqForm(true)}>
              Я психолог — подать заявку
            </button>
          ) : (
            <div className="st-form st-form--become">
              <label className="st-labeled"><span className="ds-label">ФИО</span>
                <input value={reqFullName} onChange={e => setReqFullName(e.target.value)} placeholder="Как в дипломе" aria-label="ФИО" maxLength={LIM.THERAPIST_REQUEST_NAME_MAX} className="ds-input" /></label>
              <div className="st-labeled"><span className="ds-label" aria-hidden="true">Квалификация</span>
                <LimitedTextarea max={LIM.THERAPIST_REQUEST_QUAL_MAX} value={reqQual} onChange={e => setReqQual(e.target.value)} rows={3} placeholder="Образование, направление, опыт, сертификаты" aria-label="Квалификация" className="ds-textarea" /></div>
              <label className="st-labeled"><span className="ds-label">Контакты</span>
                <input value={reqContacts} onChange={e => setReqContacts(e.target.value)} placeholder="Сайт или @telegram" aria-label="Контакты" maxLength={LIM.THERAPIST_REQUEST_CONTACTS_MAX} className="ds-input" /></label>
              <div className="st-labeled"><span className="ds-label" aria-hidden="true">Сообщение — необязательно</span>
                <LimitedTextarea max={LIM.THERAPIST_REQUEST_MESSAGE_MAX} value={reqMsg} onChange={e => setReqMsg(e.target.value)} rows={2} aria-label="Сообщение — необязательно" className="ds-textarea" /></div>
              {reqError && <div className="st-err">{reqError}</div>}
              <div className="st-actions">
                <button className="ds-btn" disabled={reqBusy} onClick={submitTherapistRequest}>{reqBusy ? 'Отправляю…' : 'Отправить заявку'}</button>
                <button type="button" className="ds-link st-act" onClick={closeForm}>Отмена</button>
              </div>
            </div>
          )}
        </>)}
      </div>
    </SSection>
  );
}
