import type { Ref } from 'react';
import { ExternalLink } from '../../host/ExternalLink';
import { LEAD_PD_CONSENT_DOC } from '../../../../shared/src/booking/leadConsent';
import { CONSENT_HINTS, type BookingConsentKey, type BookingConsentValue } from './bookingConsentsModel';

interface Props {
  value: BookingConsentValue;
  onChange: (key: BookingConsentKey, checked: boolean) => void;
  /** Галочка, к которой показать подсказку (форма записи на визитке после сабмита). */
  invalid?: BookingConsentKey | null;
  refs?: Partial<Record<BookingConsentKey, Ref<HTMLInputElement>>>;
  /** Платная запись: оферта — договор оказания услуг. */
  paid?: boolean;
  idPrefix: string;
}

const rowSt = { display: 'flex', alignItems: 'center', gap: 'var(--space-10)', cursor: 'pointer', minHeight: 44 } as const;
const textSt = { fontSize: '0.8125rem', color: 'var(--text-faint)', lineHeight: 1.5, textAlign: 'left' } as const;
const hintSt = { fontSize: '0.75rem', color: 'var(--accent-red)', margin: 0 } as const;

/**
 * Две отдельные отметки записи на консультацию: оферта и согласие на обработку
 * ПДн (ч. 1 ст. 9 152-ФЗ — согласие отдельным действием). Одна на визитку и «Мой терапевт».
 */
export function BookingConsents({ value, onChange, invalid = null, refs, paid = false, idPrefix }: Props) {
  const row = (key: BookingConsentKey, label: React.ReactNode) => {
    const hintId = `${idPrefix}-${key}-hint`;
    return (
      <div key={key}>
        <label style={rowSt}>
          <input
            type="checkbox" ref={refs?.[key]} checked={value[key]}
            onChange={(e) => onChange(key, e.target.checked)}
            style={{ flexShrink: 0, accentColor: 'var(--accent)' }}
            aria-invalid={invalid === key || undefined}
            aria-describedby={invalid === key ? hintId : undefined}
          />
          <span style={textSt}>{label}</span>
        </label>
        {invalid === key && <p id={hintId} style={hintSt}>{CONSENT_HINTS[key]}</p>}
      </div>
    );
  };
  return (
    <div style={{ display: 'flex', flexDirection: 'column' }}>
      {row('offer', <>Принимаю условия <ExternalLink href="/offer" className="u-link">публичной оферты</ExternalLink>{paid ? ' (договора оказания услуг)' : ''}</>)}
      {row('pdn', <>Даю <ExternalLink href={LEAD_PD_CONSENT_DOC} className="u-link">согласие на обработку персональных данных</ExternalLink></>)}
    </div>
  );
}
