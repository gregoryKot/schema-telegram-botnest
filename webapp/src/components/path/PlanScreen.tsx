import { useEffect, useState } from 'react';
import { PathHeader } from './PathHeader';
import { NeedPersonLink } from './NeedPersonLink';
import { PlanReminders, PlanRemove } from './PlanExtras';
import { announcePlanChanged, trackPath } from './usePathStep';
import { CrisisCard } from '../CrisisCard';
import { FocusTrap } from '../FocusTrap';
import { Skeleton } from '../Skeleton';
import { PaperAlert } from '../paper/PaperAlert';
import { CaseSaveError } from '../caseFlow/CaseSaveError';
import { LimitedTextarea } from '../../../../shared/src/components/LimitedTextarea';
import { useHistorySheet } from '../../hooks/useHistorySheet';
import { useReportedData } from '../../hooks/useAsyncData';
import { useSelfMapData } from '../../hooks/useSelfMapData';
import { sheetEnter } from '../../hooks/openSheets';
import { detectCrisisAny } from '../../utils/crisisMarkers';
import { api, reportClientError, type HardDayPlan } from '../../api';
import { haptic } from '../../haptic';
import { DIARY_FIELD_MAX } from '../../../../shared/src/limits/textLimits';
import { HARD_DAY_ACTIONS } from '../../../../shared/src/path/hardDayActions';
import { planNeed, planWho } from '../../../../shared/src/path/planView';
import { selfAnswerPhrases } from '../../../../shared/src/path/selfAnswerPhrases';
import { glue } from '../../../../shared/src/utils/typo';
import '../../styles/path.css';

const loadPlan = (): Promise<HardDayPlan | null | undefined> => api.getHardDayPlan();

/** «Мой план на трудный день»: фраза себе, кто выходит, чего не хватает (из карты) и что сделать. */
export function PlanSheet({ onClose, fromPath, withTherapist }: { onClose: () => void; fromPath?: boolean; withTherapist?: boolean }) {
  const goBack = useHistorySheet(onClose);
  const plan = useReportedData('hardDayPlan', loadPlan, undefined);
  const { focus, failed: mapFailed } = useSelfMapData();
  const [draft, setDraft] = useState<string | null>(null);
  const [picks, setPicks] = useState<string[] | null>(null);
  const [editing, setEditing] = useState(false);
  const [state, setState] = useState<'idle' | 'saving' | 'failed' | 'done'>('idle');
  useEffect(() => { trackPath('plan_open'); }, []);

  const own = focus?.supporter?.phrase.replace(/^«|»$/g, '') ?? '';
  const phrase = draft ?? plan.data?.phrase ?? own;
  const actions = picks ?? plan.data?.actions ?? [];
  // Без сохранённого плана ждём карту: из неё приходит фраза.
  const ready = plan.data !== undefined && (plan.data !== null || focus !== null || mapFailed);
  const writing = editing || draft !== null || !phrase.trim();
  const crisis = ready && detectCrisisAny(phrase);
  const busy = state === 'saving';
  const who = focus && planWho(focus.forward);
  const need = focus && planNeed(focus.needId);

  // Любая правка возвращает «Сохранить»: после кризисного текста на его месте стоит «Готово».
  const write = (text: string) => { setDraft(text); setState('idle'); };
  const toggle = (id: string) => { setPicks(actions.includes(id) ? actions.filter((x) => x !== id) : [...actions, id]); setState('idle'); };

  const save = async () => {
    haptic.tap();
    setState('saving');
    try {
      await api.saveHardDayPlan({ phrase: phrase.trim(), actions });
    } catch (error) {
      reportClientError({ message: 'hard day plan save failed', section: 'hardDayPlan', error });
      setState('failed');
      return;
    }
    trackPath('plan_saved');
    announcePlanChanged();
    // Кризисный текст: лист остаётся с карточкой помощи, уходят кнопкой.
    if (crisis) setState('done'); else goBack();
  };
  const removed = () => { plan.setData(null); setDraft(null); setPicks(null); setEditing(false); setState('idle'); announcePlanChanged(); };

  return (
    <FocusTrap label="Мой план на трудный день">
      <div ref={sheetEnter} className="ex2-screen">
        <div className="pt-page">
          <PathHeader onBack={() => goBack()} step={withTherapist ? null : 5} busy={busy} fromPlan
            right={fromPath ? <span className="pt-head-step">Мой путь · 5 из 5</span> : undefined} />
          <h1 className="pt-title">Мой план на трудный день</h1>
          {plan.failed && <PaperAlert title="Не удалось загрузить план" sign="cup" onRetry={() => void plan.retry()} />}
          {!plan.failed && !ready && <Skeleton height={280} radius="var(--r-24)" />}
          {!plan.failed && ready && (
            <>
              {writing ? (
                <>
                  <p className="pt-note">Что себе сказать</p>
                  <LimitedTextarea max={DIARY_FIELD_MAX} className="ds-textarea pt-own" rows={3} value={phrase} disabled={busy}
                    aria-label="Что себе сказать" placeholder="Своими словами…" onChange={(e) => write(e.target.value)} />
                  {!own && !plan.data && selfAnswerPhrases(focus?.needId ?? null).map((p) => (
                    <button key={p} type="button" aria-pressed={phrase === p} disabled={busy}
                      className={`ds-chip ds-chip--toggle pt-choice${phrase === p ? ' is-on' : ''}`}
                      onClick={() => { haptic.tap(); write(p); }}>{glue(p)}</button>
                  ))}
                </>
              ) : (
                <div className="pt-field">
                  <button type="button" className="pt-field-edit" disabled={busy} onClick={() => setEditing(true)}>Что себе сказать · изменить</button>
                  {!crisis && <p className="pt-field-title">{glue(`«${phrase}»`)}</p>}
                </div>
              )}
              {crisis && <CrisisCard surface="hard_day_plan" />}
              {who && <p className="pt-row"><span className="pt-note">Кто обычно выходит</span>{who}</p>}
              {need && <p className="pt-row"><span className="pt-note">Чего не хватает</span>{need}</p>}
              <p className="pt-note">Что сделать</p>
              <div className="pt-acts">
                {HARD_DAY_ACTIONS.map((a) => {
                  const on = actions.includes(a.id);
                  return (
                    <button key={a.id} type="button" aria-pressed={on} disabled={busy} className={`ds-chip ds-chip--toggle${on ? ' is-on' : ''}`}
                      onClick={() => { haptic.tap(); toggle(a.id); }}>{a.label}</button>
                  );
                })}
              </div>
              <p className="pt-note">Тяжело две недели подряд или стало резко хуже — повод поговорить с человеком.</p>
              {state === 'failed' && <CaseSaveError />}
            </>
          )}
          <div className="pt-end">
            {state === 'done' ? (
              <button type="button" className="ds-btn ds-btn--lg pt-main" onClick={() => goBack()}>Готово</button>
            ) : ready && !plan.failed && (
              <>
                <button type="button" className="ds-btn ds-btn--lg pt-main pt-save" disabled={!phrase.trim() || busy}
                  onClick={() => { void save(); }}>{busy ? 'Сохраняю…' : 'Сохранить план'}</button>
                {!withTherapist && <PlanReminders />}
                {plan.data && <PlanRemove onRemoved={removed} />}
              </>
            )}
            <NeedPersonLink />
          </div>
        </div>
      </div>
    </FocusTrap>
  );
}
