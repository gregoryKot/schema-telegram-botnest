import { useState } from 'react';
import { CONSENT_RENEW_NOTE } from '../../../shared/src/onboarding/consentRenew';
import { DeleteAccountDialog } from './DeleteAccountDialog';

// Повторное согласие не запирает ни помощь, ни выход: телефон кризисной линии (правило №7)
// и удаление аккаунта доступны на самом экране, до отметки.
export function ConsentRenewNote() {
  const [deleting, setDeleting] = useState(false);
  return (
    <>
      <p>{CONSENT_RENEW_NOTE}</p>
      <p>
        Если сейчас тяжело: <a className="ds-link ds-link--inline" href="tel:88001004994">8-800-100-49-94</a> (бесплатно),
        детская линия — <a className="ds-link ds-link--inline" href="tel:88002000122">8-800-2000-122</a>.
      </p>
      <p>
        <button type="button" className="ds-link ds-link--danger" onClick={() => setDeleting(true)}>Удалить аккаунт</button>
      </p>
      {deleting && <DeleteAccountDialog onClose={() => setDeleting(false)} />}
    </>
  );
}
