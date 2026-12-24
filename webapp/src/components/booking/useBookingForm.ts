import { useRef, useState } from 'react';
import { trackGoalOnce } from '../../lib/metrika';
import type { ContactChannel } from '../../../../shared/src/booking/contactChannel';
import { NO_CONSENTS, missingConsent } from './bookingConsentsModel';
import type { InvalidField } from './fieldHints';

/** Поля формы записи и их проверка; правка поля снимает только его подсказку. */
export function useBookingForm() {
  const [name, setNameValue] = useState('');
  const [contact, setContactValue] = useState('');
  const [channel, setChannel] = useState<ContactChannel>('telegram');
  const [message, setMessage] = useState('');
  const [consents, setConsents] = useState(NO_CONSENTS); // оферта и ПДн — две отметки (ч. 1 ст. 9 152-ФЗ)
  const [confirmNotice, setConfirmValue] = useState(false); // переживает переключение формата: ответ на тот же текст
  const [returning, setReturning] = useState(false);
  const [website, setWebsite] = useState(''); // honeypot — stays empty for humans
  const [invalidField, setInvalidField] = useState<InvalidField | null>(null);
  const formFocused = useRef(false);
  const nameRef = useRef<HTMLInputElement>(null);
  const contactRef = useRef<HTMLInputElement>(null);
  const offerRef = useRef<HTMLInputElement>(null);
  const pdnRef = useRef<HTMLInputElement>(null);
  const confirmRef = useRef<HTMLInputElement>(null);

  const clear = (field: InvalidField) => setInvalidField((current) => (current === field ? null : current));

  /** Первое незаполненное обязательное поле; needConfirm — нужна отметка знакомства. */
  const missingField = (needConfirm: boolean): InvalidField | null => {
    if (!name.trim()) return 'name';
    if (!contact.trim()) return 'contact';
    if (needConfirm && !confirmNotice) return 'confirmNotice';
    return missingConsent(consents);
  };

  const markInvalid = (field: InvalidField | null) => {
    setInvalidField(field);
    if (!field) return;
    ({ name: nameRef, contact: contactRef, confirmNotice: confirmRef, offer: offerRef, pdn: pdnRef })[field].current?.focus();
  };

  return {
    name, contact, channel, message, consents, confirmNotice, returning, website, invalidField,
    nameRef, contactRef, offerRef, pdnRef, confirmRef,
    setChannel, setMessage, setReturning, setWebsite, missingField, markInvalid,
    setName: (value: string) => { setNameValue(value); clear('name'); },
    setContact: (value: string) => { setContactValue(value); clear('contact'); },
    setConfirmNotice: (value: boolean) => { setConfirmValue(value); clear('confirmNotice'); },
    setConsent: (key: 'offer' | 'pdn', value: boolean) => { setConsents((c) => ({ ...c, [key]: value })); clear(key); },
    onFieldFocus: () => {
      if (formFocused.current) return;
      formFocused.current = true;
      trackGoalOnce('booking_form_focus');
    },
  };
}
