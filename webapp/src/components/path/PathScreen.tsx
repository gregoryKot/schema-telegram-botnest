import { lazy, Suspense, useState } from 'react';
import { PathHeader } from './PathHeader';
import { PathStops } from './PathStops';
import { PlanSheet } from './lazyPath';
import { NeedPersonLink } from './NeedPersonLink';
import { trackPath, usePathStep } from './usePathStep';
import { FocusTrap } from '../FocusTrap';
import { Skeleton } from '../Skeleton';
import { PaperAlert } from '../paper/PaperAlert';
import { useHistorySheet } from '../../hooks/useHistorySheet';
import { sheetEnter } from '../../hooks/openSheets';
import { useTr } from '../../utils/addressForm';
import { haptic } from '../../haptic';
import { pathNeed, pathSummary, type PathAction } from '../../../../shared/src/path/pathScreen';
import '../../styles/path.css';

const JourneySheet = lazy(() => import('../JourneySheet').then((m) => ({ default: m.JourneySheet })));

/** Куда ведут кнопки шагов; без них (открыли из шапки другого экрана) кнопки шага нет. */
export type PathActions = Record<PathAction, () => void>;

/** «Мой путь»: пять шагов, что нужно для следующего, план (шаг 5) и лента записей. */
export function PathScreen({ onClose, actions, fromPlan }: {
  onClose: () => void; actions?: PathActions; fromPlan?: boolean;
}) {
  const goBack = useHistorySheet(onClose);
  const tr = useTr();
  const { step, facts, failed, retry } = usePathStep();
  const [layer, setLayer] = useState<'plan' | 'feed' | null>(null);
  const need = facts && typeof step === 'number' && step < 5 ? pathNeed(step as 1 | 2 | 3 | 4, facts) : null;
  const open5 = step === 5 || step === 'done';
  const summary = facts ? pathSummary(facts) : '';

  return (
    <FocusTrap label="Мой путь">
      <div ref={sheetEnter} className="ex2-screen">
        <div className="pt-page">
          <PathHeader onBack={() => goBack()} step={null} />
          <h1 className="pt-title">Мой путь</h1>
          {failed && !facts && <PaperAlert title="Не удалось загрузить путь" sign="cup" onRetry={() => void retry()} />}
          {!failed && !facts && <Skeleton height={260} radius="var(--r-28)" />}
          {step !== null && <PathStops step={step} hint={need?.hint} />}
          {summary && <p className="pt-note">{summary}</p>}
          {open5 && (
            <div className="pt-field">
              <p>{step === 'done' ? 'Шаги пройдены' : 'Шаг 5 · дальше самостоятельно'}</p>
              <h2 className="pt-field-title">{step === 'done' ? 'Мой' : 'Свой'} план на трудный день</h2>
              <p>{tr('Из твоей карты и твоих слов.', 'Из вашей карты и ваших слов.')}</p>
              <button type="button" className="ds-btn ds-btn--lg pt-main pt-on-field"
                // Открыли с листа плана — возвращаемся на него: второй лист затёр бы сохранённое старыми данными.
                onClick={() => { haptic.tap(); if (fromPlan) goBack(); else setLayer('plan'); }}>{step === 'done' ? 'Открыть план' : 'Собрать план'}</button>
            </div>
          )}
          <div className="pt-end">
            {need && actions && (
              <button type="button" className="ds-btn ds-btn--lg pt-main"
                onClick={() => { haptic.tap(); trackPath('path_step'); goBack(actions[need.action]); }}>{need.button}</button>
            )}
            <button type="button" className="ds-link pt-link" onClick={() => { haptic.tap(); trackPath('path_feed'); setLayer('feed'); }}>Лента записей</button>
            {step === 5 && <button type="button" className="ds-link pt-link" onClick={() => goBack()}>Не сейчас</button>}
            <NeedPersonLink />
          </div>
        </div>
        <Suspense fallback={null}>
          {layer === 'plan' && <PlanSheet fromPath onClose={() => setLayer(null)} />}
          {layer === 'feed' && (
            <JourneySheet zIndex={200} onClose={() => setLayer(null)} onOpenTracker={actions && (() => goBack(actions.tracker))} />
          )}
        </Suspense>
      </div>
    </FocusTrap>
  );
}
