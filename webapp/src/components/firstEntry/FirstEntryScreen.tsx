import { useEffect, useRef, useState } from 'react';
import { api, reportClientError } from '../../api';
import { useAddressForm, useSetAddressForm, useTr, type AddressForm } from '../../utils/addressForm';
import { useAddressFormChoice } from '../../../../shared/src/settings/useAddressFormChoice';
import { markAddressFormAsked } from '../../../../shared/src/settings/addressFormPrompt';
import {
  CONSENT_NOT_THERAPY_CHECK, CONSENT_NOT_THERAPY_TEXT, CONSENT_PRIVACY_PARAGRAPHS, consentsReady,
} from '../../../../shared/src/onboarding/consents';
import { ONBOARDING_STEP_EVENT, type OnboardingStep } from '../../../../shared/src/share/analytics';
import { PATH_STEP_NAMES } from '../../../../shared/src/path/pathStep';
import { Disclosure } from '../../../../shared/src/components/Disclosure';
import { Dialog } from '../Dialog';
import { ConsentCheckLabel } from '../ConsentCheckLabel';
import { ConsentRenewNote } from '../ConsentRenewNote';
import { PaperAlert } from '../paper/PaperAlert';
import { LoginShell } from '../../pages/login/LoginShell';
import type { FirstEntryPlan } from './useFirstEntry';
import '../../styles/path.css';
import '../../styles/first-entry.css';

interface Props {
  plan: FirstEntryPlan;
  /** Запись согласия на сервере (useConsentGate): false — не записалось, экран остаётся. */
  accept: () => Promise<boolean>;
  acceptFailed: boolean;
  onDone: () => void;
}

const FORMS: ReadonlyArray<{ id: AddressForm; label: string }> = [{ id: 'ty', label: 'на ты' }, { id: 'vy', label: 'на вы' }];

// Первый вход одним экраном: путь, «ты/вы» и согласия. Закрыть без «Начать» нельзя (у окна нет
// onClose): «Назад» браузера не обходит согласия. Слой 600 — выше любого листа: согласие может прийти поверх открытого.
export function FirstEntryScreen({ plan, accept, acceptFailed, onDone }: Props) {
  const tr = useTr();
  const form = useAddressForm();
  const setForm = useSetAddressForm();
  const [privacy, setPrivacy] = useState(false);
  const [adult, setAdult] = useState(false);
  const [busy, setBusy] = useState(false);
  // Замок на двойной тап: state второй тап того же кадра ещё не видит.
  const locked = useRef(false);
  const lock = (on: boolean) => { locked.current = on; setBusy(on); };
  // Форму пишем, только если человек её выбрал: нетронутый чип — не выбор.
  const chosen = useRef(false);
  const accepted = useRef(false);
  const sent = useRef<Set<OnboardingStep>>(new Set());
  const newcomer = plan.path || plan.consent === 'needed';

  const track = (step: OnboardingStep) => {
    if (!newcomer || sent.current.has(step)) return;
    sent.current.add(step);
    api.trackEvent(ONBOARDING_STEP_EVENT, { step });
  };
  useEffect(() => { track('first_screen'); }, []); // eslint-disable-line react-hooks/exhaustive-deps -- показ считается один раз

  const finish = () => { track('done'); onDone(); };
  const saveFailed: typeof reportClientError = (payload) => { lock(false); reportClientError(payload); };
  const { failed, choose } = useAddressFormChoice(setForm, api.updateSettings, saveFailed, () => {
    markAddressFormAsked();
    finish();
  });
  const later = () => { markAddressFormAsked(); finish(); };
  const ready = !plan.consent || consentsReady(privacy, adult);

  async function start() {
    if (!ready || locked.current) return;
    lock(true);
    if (plan.consent && !accepted.current) accepted.current = await accept();
    if (plan.consent && !accepted.current) { lock(false); return; }
    if (plan.askForm && chosen.current) choose(form);
    else if (plan.askForm) later();
    else finish();
  }

  return (
    <Dialog label={plan.consent ? 'Первый вход и согласия' : 'Первый вход'} zIndex={600}>
      <LoginShell inDialog>
      <div className="fe-screen">
        <h1 className="fe-title">{plan.name ? `Привет, ${plan.name}` : 'Привет'}</h1>
        {plan.consent === 'renew' && <div className="fe-note"><ConsentRenewNote /></div>}
        {plan.path && (
          <>
            <p className="fe-lead">Здесь один путь из пяти шагов. Торопиться некуда.</p>
            <div className="pt-field">
              <p>Шаг 1 · начинаем с него</p>
              <h2 className="pt-field-title">{PATH_STEP_NAMES[0]}</h2>
              <p>Отметка раз в день, одна минута.</p>
            </div>
            <ol className="fe-steps" start={2}>
              {PATH_STEP_NAMES.slice(1).map((name, i) => (
                <li key={name}><span className="fe-num" aria-hidden="true">{i + 2}</span>{name}</li>
              ))}
            </ol>
          </>
        )}

        <div className="fe-end">
          {plan.askForm && (
            <div className="fe-forms" role="group" aria-label="Как обращаться">
              {!plan.path && <span className="fe-forms-label">Как удобнее общаться?</span>}
              {FORMS.map((f) => (
                <button key={f.id} type="button" className={`ds-chip ds-chip--toggle fe-form${form === f.id ? ' is-on' : ''}`}
                  aria-pressed={form === f.id} onClick={() => { chosen.current = true; setForm(f.id); track('first_form'); }}>
                  {f.label}</button>
              ))}
              <span className="fe-forms-label">Поменять можно в любой момент в настройках.</span>
            </div>
          )}

          {plan.consent && (
            <>
              <Disclosure title="Что будет с данными" className="fe-more">
                <p>{CONSENT_NOT_THERAPY_TEXT}</p>
                {CONSENT_PRIVACY_PARAGRAPHS.map((p) => <p key={p}>{p}</p>)}
                <p><a className="ds-link ds-link--inline" href="/consent" target="_blank" rel="noopener noreferrer">Текст согласия →</a></p>
              </Disclosure>
              <a className="ds-link fe-privacy" href="/privacy" target="_blank" rel="noopener noreferrer">Политика конфиденциальности →</a>
              <label className="fe-check">
                <input type="checkbox" className="ds-check" checked={privacy} onChange={(e) => setPrivacy(e.target.checked)} />
                <ConsentCheckLabel />
              </label>
              <label className="fe-check">
                <input type="checkbox" className="ds-check" checked={adult} onChange={(e) => setAdult(e.target.checked)} />
                <span>{CONSENT_NOT_THERAPY_CHECK}</span>
              </label>
            </>
          )}

          {acceptFailed && (
            <PaperAlert title="Не получилось сохранить согласие." text={tr('Проверь сеть и попробуй ещё раз.', 'Проверьте сеть и попробуйте ещё раз.')} />
          )}
          {failed && (
            <>
              <PaperAlert title="Не удалось сохранить выбор." text={tr('Проверь сеть и попробуй ещё раз.', 'Проверьте сеть и попробуйте ещё раз.')} />
              <button type="button" className="ds-link fe-later" onClick={later}>Позже</button>
            </>
          )}
          <button type="button" className="ds-btn ds-btn--lg fe-start" disabled={!ready || busy} onClick={() => void start()}>Начать</button>
        </div>
      </div>
      </LoginShell>
    </Dialog>
  );
}
