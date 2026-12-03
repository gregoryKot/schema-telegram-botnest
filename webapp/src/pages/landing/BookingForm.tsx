import { useState } from 'react';
import { api, reportClientError } from '../../api';
import { leadSource } from '../../utils/leadSource';
import { TG_URL } from './constants';
import { trackGoal } from '../../lib/metrika';
import { ContactChannelField } from '../../components/booking/ContactChannelField';
import { RequestField } from '../../components/booking/RequestField';
import { BookingCrisisNote } from '../../components/booking/BookingCrisisNote';
import { fieldLabel as labelSt } from '../../components/booking/fieldLabelStyle';
import type { ContactChannel } from '../../../../shared/src/booking/contactChannel';
import { LeadConsents } from './LeadConsents';
import { leadConsentPayload } from '../../../../shared/src/booking/leadConsent';
import { BOOKING_MESSAGE_MAX, BOOKING_NAME_MAX } from '../../../../shared/src/limits/textLimits';
// ─── Простая заявка «напишите мне» — основной путь записи на визитке ─────────
export function BookingForm() {
  const [name, setName]       = useState('');
  const [contact, setContact] = useState('');
  const [channel, setChannel] = useState<ContactChannel>('telegram');
  const [message, setMessage] = useState('');
  const [consents, setConsents] = useState({ policy: false, pdn: false });
  const consentBody = leadConsentPayload(consents.policy, consents.pdn);
  const consent = consentBody !== null;
  const [status, setStatus]   = useState<'idle' | 'loading' | 'done' | 'error'>('idle');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !contact.trim() || !consentBody) return;
    setStatus('loading');
    try {
      await api.submitBooking({ name: name.trim(), contact: contact.trim(), message: message.trim() || undefined, source: leadSource(), channel, ...consentBody });
      setStatus('done');
      trackGoal('booking_submit'); trackGoal('lead_submit', { channel }); // booking_submit — все заявки; lead_submit — только простая форма (слоты: booking_intro/session)
    } catch (err) { const st = (err as { status?: number } | null)?.status; reportClientError({ message: `lead submit failed: ${st ? `HTTP ${st}` : String(err)}`, section: 'booking' }); setStatus('error'); } // №14: тупик сообщает наверх
  };

  if (status === 'done') return (
    <div className="bk-done">
      <h3>Заявка отправлена</h3>
      <p>Свяжусь с вами в течение дня – обсудим время для знакомства. Если написали вечером, отвечу утром.</p>
      <BookingCrisisNote text={message} />
    </div>
  );

  return (
    <form onSubmit={submit} className="bk-form">
      <div className="bk-field">
        <label htmlFor="booking-name" style={labelSt}>Имя *</label>
        <div className="bk-field-body"><input id="booking-name" className="ym-disable-keys ds-input" placeholder="Ваше имя" value={name} onChange={e => setName(e.target.value)} required maxLength={BOOKING_NAME_MAX} /></div>
      </div>
      <ContactChannelField id="booking-contact" channel={channel} onChannelChange={setChannel} value={contact} onChange={setContact} labelStyle={labelSt} />
      <RequestField value={message} onChange={setMessage} labelStyle={labelSt} minHeight={78} max={BOOKING_MESSAGE_MAX} />
      <LeadConsents value={consents} onChange={setConsents} />
      {status === 'error' && <p className="bk-error">Что-то не отправилось. Напишите мне напрямую в Telegram – отвечу лично: <a href={TG_URL}>@kotlarewski</a></p>}
      <div className="pq-cta">
        <button type="submit" className="pq-btn" disabled={status === 'loading' || !name.trim() || !contact.trim() || !consent}>
          {status === 'loading' ? 'Отправляю…' : 'Написать →'}
        </button>
        <span>Первая встреча 15 минут – бесплатно. Никаких обязательств.</span>
      </div>
    </form>
  );
}
