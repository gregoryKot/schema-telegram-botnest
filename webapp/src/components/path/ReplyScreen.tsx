import { useEffect, useRef, useState } from 'react';
import { PathHeader } from './PathHeader';
import { NeedPersonLink } from './NeedPersonLink';
import { usePathStep } from './usePathStep';
import { CrisisCard } from '../CrisisCard';
import { FocusTrap } from '../FocusTrap';
import { CaseSaveError } from '../caseFlow/CaseSaveError';
import { LimitedTextarea } from '../../../../shared/src/components/LimitedTextarea';
import { useHistorySheet } from '../../hooks/useHistorySheet';
import { sheetEnter } from '../../hooks/openSheets';
import { useTr } from '../../utils/addressForm';
import { detectCrisisAny } from '../../utils/crisisMarkers';
import { api, reportClientError } from '../../api';
import { haptic } from '../../haptic';
import { DIARY_FIELD_MAX } from '../../../../shared/src/limits/textLimits';
import { NEED_NAMES_GEN } from '../../../../shared/src/needs/needNames';
import { modeClinicalName } from '../../../../shared/src/mode/modeDisplayName';
import { selfAnswerPhrases } from '../../../../shared/src/path/selfAnswerPhrases';
import { glue } from '../../../../shared/src/utils/typo';
import { SELF_MAP_LINK_EVENT, type SelfMapLinkTarget } from '../../../../shared/src/share/analytics';
import '../../styles/path.css';

const track = (to: SelfMapLinkTarget) => { void api.trackEvent(SELF_MAP_LINK_EVENT, { to }); };

/** «Ответить себе»: готовая фраза Здорового Взрослого или свои слова; писать не обязательно. */
export function ReplySheet({ modeId, needId, onClose, onSaved }: {
  modeId: string;
  needId: string | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const saved = useRef(false);
  // Закрытие любым путём после сохранения (и «Назад» браузера) обновляет карту.
  const goBack = useHistorySheet(() => { onClose(); if (saved.current) onSaved(); });
  const tr = useTr();
  const { step } = usePathStep();
  const [picked, setPicked] = useState<string | null>(null);
  const [own, setOwn] = useState('');
  const [state, setState] = useState<'idle' | 'saving' | 'failed' | 'done'>('idle');
  const text = picked ?? own.trim();
  const lacked = needId ? NEED_NAMES_GEN[needId] : undefined;
  const choose = tr('Выбери фразу или напиши свою.', 'Выберите фразу или напишите свою.');
  useEffect(() => { track('reply_shown'); }, []);

  const busy = state === 'saving';
  const done = state === 'done';
  const crisis = detectCrisisAny(own);

  const say = async () => {
    haptic.tap();
    setState('saving');
    try {
      await api.createSelfAnswer({ text, modeId });
      track(picked ? 'reply_ready' : 'reply_own');
      saved.current = true;
      // Кризисный свой текст: лист остаётся с карточкой помощи, уходят кнопкой.
      if (crisis) setState('done'); else goBack();
    } catch (error) {
      reportClientError({ message: 'self answer save failed', section: 'reply', error });
      setState('failed');
    }
  };

  return (
    <FocusTrap label="Ответить себе">
      <div ref={sheetEnter} className="ex2-screen">
        <div className="pt-page">
          <PathHeader onBack={() => goBack()} step={step} busy={busy} />
          {!done && (
            <>
              <h1 className="pt-title">{'Что сказал\u00a0бы спокойный взрослый?'}</h1>
              <p className="pt-note">В схема-терапии этот голос зовут <b>{modeClinicalName('healthy_adult')}</b>.</p>
              <p className="pt-lead">{glue(lacked ? `${tr('Тебе', 'Вам')} не хватило ${lacked}. ${choose}` : choose)}</p>
              {selfAnswerPhrases(needId).map((phrase) => (
                <button key={phrase} type="button" aria-pressed={picked === phrase}
                  className={`ds-chip ds-chip--toggle pt-choice${picked === phrase ? ' is-on' : ''}`}
                  onClick={() => { haptic.tap(); setPicked(picked === phrase ? null : phrase); }}>{glue(phrase)}</button>
              ))}
              <LimitedTextarea max={DIARY_FIELD_MAX} className={`ds-textarea pt-own${!picked && own.trim() ? ' is-on' : ''}`} rows={3} value={own}
                aria-label="Своими словами" placeholder="Своими словами…"
                onClick={() => { if (own.trim()) setPicked(null); }}
                onChange={(e) => { setOwn(e.target.value); setPicked(null); }} />
              {picked && own.trim() && (
                <p className="pt-note" role="status">{glue(tr('Сохранится выбранная фраза. Чтобы сохранить своё, нажми на поле.', 'Сохранится выбранная фраза. Чтобы сохранить своё, нажмите на поле.'))}</p>
              )}
            </>
          )}
          {crisis && <CrisisCard surface="self_answer" />}
          {state === 'failed' && <CaseSaveError />}
          <div className="pt-end">
            {done ? (
              <button type="button" className="ds-btn ds-btn--lg pt-main" onClick={() => goBack()}>Вернуться на карту</button>
            ) : (
              <>
                <button type="button" className="ds-btn ds-btn--lg pt-main" disabled={!text || busy} onClick={() => { void say(); }}>
                  {busy ? 'Сохраняю…' : 'Сказать это себе'}
                </button>
                <button type="button" className="ds-link pt-link" disabled={busy} onClick={() => { haptic.tap(); track('reply_skip'); goBack(); }}>Пропустить</button>
                <NeedPersonLink />
              </>
            )}
          </div>
        </div>
      </div>
    </FocusTrap>
  );
}
