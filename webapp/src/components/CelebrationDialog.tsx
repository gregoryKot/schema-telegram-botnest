// Празднование серии — общий Dialog со сценой сверху; поведение (конфетти, веха, шаринг) —
// shared/src/hooks/useCelebration, платформенное приходит пропсами из обёртки Celebration.tsx.
// «Закрыть», Escape и фон — goBack; onDone зовёт useHistorySheet, когда запись снята, поэтому лист из
// onDone («Колесо детства» в AppShell) кладёт свою запись после go(-1), как goBack(then).
// Вид: сцена SceneCheckIn на плашке окна по центру, как знак достижения; полоски — сегодняшние оценки
// (dayStrokeValues, неоценённая — пустым тоном); число серии — крупным заголовком под ней.
import { getMilestoneText, pluralDays } from '../../../shared/src/utils/celebrationText';
import { useCelebration } from '../../../shared/src/hooks/useCelebration';
import { CopyFailedHint } from '../../../shared/src/components/CopyFailedHint';
import { SceneCheckIn } from './art/LandingScenesMore';
import { SignArt } from './art/SignArt';
import { dayStrokeValues } from '../../../shared/src/needs/dayStrokes';
import { glue } from '../../../shared/src/utils/typo';
import { Dialog } from './Dialog';
import { useHistorySheet } from '../hooks/useHistorySheet';

interface Props {
  streak: number;
  onDone: () => void;
  insight?: string | null;
  /** Сегодняшние оценки — полоски сцены; нет — все пять пустым тоном. */
  ratings?: Record<string, number>;
  tr: (ty: string, vy: string) => string;
  botShortUrl: string;
  trackEvent: (name: string, meta?: Record<string, unknown>) => void;
}

export function CelebrationDialog({ streak, onDone, insight, ratings, tr, botShortUrl, trackEvent }: Props) {
  const goBack = useHistorySheet(onDone);
  const { canvasRef, copied, failed, share, isMilestone } = useCelebration(streak, botShortUrl, trackEvent);

  const title = `${streak} ${pluralDays(streak)} подряд`;
  const text = getMilestoneText(streak); // без вехи это та же строка, что число и заголовок

  return (
    <Dialog
      label={title}
      onClose={goBack}
      closeOnEscape center zIndex={500}
      underlay={<canvas ref={canvasRef} className="sk-celebr-canvas" />}
    >
      <div className="sk-celebr-top">
        <div className="sign-plate sign-plate--window is-center sk-celebr-band" aria-hidden="true">
          <SceneCheckIn days={streak} values={dayStrokeValues(ratings ?? {})} />
          {isMilestone && <span className="sk-celebr-leaf"><SignArt sign="leaf" size="square" /></span>}
        </div>
        <div data-milestone={isMilestone ? 'yes' : 'no'} className="ds-num sk-celebr-num">{streak}</div>
      </div>
      <h2 className="sk-dialog-title">{pluralDays(streak)} подряд</h2>
      {text !== title && <p className={'sk-dialog-text' + (insight ? ' sk-celebr-tight' : '')}>{text}</p>}
      {insight && <p className="sk-dialog-text sk-celebr-insight">{glue(insight)}</p>}
      <div className="sk-dialog-actions">
        <button type="button" className="ds-btn ds-btn--secondary" onClick={goBack}>Закрыть</button>
        <button type="button" className="ds-btn" onClick={share}>{copied ? 'Скопировано!' : 'Поделиться'}</button>
      </div>
      <CopyFailedHint show={failed} tr={tr} marginTop={10} />
    </Dialog>
  );
}
