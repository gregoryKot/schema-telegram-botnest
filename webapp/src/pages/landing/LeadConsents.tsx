import { ExternalLink } from '../../host/ExternalLink';
import { LEAD_PD_CONSENT_DOC, LEAD_PRIVACY_DOC } from '../../../../shared/src/booking/leadConsent';

export interface LeadConsentValue { policy: boolean; pdn: boolean }

interface Props { value: LeadConsentValue; onChange: (v: LeadConsentValue) => void }

/** Заявка «Написать»: Политика и согласие на ПДн — две отдельные отметки (ч. 1 ст. 9 152-ФЗ). */
export function LeadConsents({ value, onChange }: Props) {
  return (
    <>
      <label className="bk-consent">
        <input type="checkbox" checked={value.policy} onChange={e => onChange({ ...value, policy: e.target.checked })} />
        <span>Принимаю <ExternalLink href={LEAD_PRIVACY_DOC}>Политику конфиденциальности</ExternalLink></span>
      </label>
      <label className="bk-consent">
        <input type="checkbox" checked={value.pdn} onChange={e => onChange({ ...value, pdn: e.target.checked })} />
        <span>Даю <ExternalLink href={LEAD_PD_CONSENT_DOC}>согласие на обработку персональных данных</ExternalLink></span>
      </label>
    </>
  );
}
