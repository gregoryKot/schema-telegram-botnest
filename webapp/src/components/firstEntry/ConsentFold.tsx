import { CONSENT_NOT_THERAPY_TEXT, CONSENT_PRIVACY_PARAGRAPHS } from '../../../../shared/src/onboarding/consents';
import { Disclosure, DS_FOLD } from '../../../../shared/src/components/Disclosure';

// «Что будет с данными» — та же строка с шевроном, что «Содержание» у документов: без коробки ds-fold.
const FOLD = { ...DS_FOLD, root: '', body: '' };

export function ConsentFold() {
  return (
    <Disclosure title="Что будет с данными" className="fe-more" classes={FOLD}>
      <p>{CONSENT_NOT_THERAPY_TEXT}</p>
      {CONSENT_PRIVACY_PARAGRAPHS.map((p) => <p key={p}>{p}</p>)}
      <p><a className="ds-link ds-link--inline" href="/consent" target="_blank" rel="noopener noreferrer">Текст согласия →</a></p>
    </Disclosure>
  );
}
