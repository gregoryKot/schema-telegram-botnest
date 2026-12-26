import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useHistorySheet } from '../../hooks/useHistorySheet';
import { useDialogA11y } from '../../../../shared/src/utils/dialogA11y';
import { glue } from '../../../../shared/src/utils/typo';
import { useTr } from '../../utils/addressForm';
import { buildTourSteps, findTarget } from './tourSteps';
import { captionPlace, holeBox, type Box } from './tourGeometry';
import { trackFirstTour } from './trackFirstTour';
import '../../styles/first-tour.css';

interface Props {
  /** true — открылась сама при первом входе; false — по «Зачем это?». */
  auto: boolean;
  /** more — на последнем шаге нажали «Подробнее»: родитель открывает «Зачем это всё». */
  onClose: (next?: 'more') => void;
}

const CAP_GUESS = 180;
const viewport = () => ({ vw: window.innerWidth, vh: window.innerHeight });
const sameBox = (a: Box | null, r: DOMRect) =>
  !!a && a.top === r.top && a.left === r.left && a.width === r.width && a.height === r.height;

// Подсказка первого входа (К9): затемнение с вырезом вокруг настоящего элемента «Сегодня»,
// подпись «что это и зачем», «Дальше» / «Пропустить» и счётчик. Esc, «Назад» и «Пропустить» — пропуск.
export function FirstRunTour({ auto, onClose }: Props) {
  const tr = useTr();
  const steps = useMemo(() => buildTourSteps(tr, !!document.querySelector('.tk-card')).filter(s => findTarget(s.target)), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [idx, setIdx] = useState(0);
  const [rect, setRect] = useState<Box | null>(null);
  const [capH, setCapH] = useState(CAP_GUESS);
  const capRef = useRef<HTMLDivElement>(null);
  const outcome = useRef<{ action: 'done' | 'skip'; next?: 'more' }>({ action: 'skip' });
  const stepRef = useRef(1);
  useEffect(() => { stepRef.current = idx + 1; }, [idx]);

  const goBack = useHistorySheet(() => {
    trackFirstTour({ action: outcome.current.action, step: stepRef.current, auto });
    onClose(outcome.current.next);
  });
  const skip = useCallback(() => { outcome.current = { action: 'skip' }; goBack(); }, [goBack]);
  const dialogA11y = useDialogA11y({ onEscape: skip });
  const titleId = useId();
  const textId = useId();

  useEffect(() => {
    if (steps.length === 0) { onClose(); return; }
    trackFirstTour({ action: 'shown', step: 1, auto });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const step = steps[idx];
  // Раскладка под подсказкой ещё доезжает (данные, шрифты, скролл): сверка рамки раз в кадр, state — только на изменение.
  useLayoutEffect(() => {
    const el = step && findTarget(step.target);
    el?.scrollIntoView?.({ block: 'center', inline: 'nearest' });
    let frame = 0;
    const measure = () => {
      const cur = step && findTarget(step.target);
      const r = cur?.getBoundingClientRect();
      setRect(prev => (!r ? null : sameBox(prev, r) ? prev : { top: r.top, left: r.left, width: r.width, height: r.height }));
      frame = requestAnimationFrame(measure);
    };
    measure();
    return () => cancelAnimationFrame(frame);
  }, [step]);

  useLayoutEffect(() => {
    const h = capRef.current?.offsetHeight;
    if (h && h !== capH) setCapH(h);
  }, [idx, capH, rect]);

  if (!step) return null;
  const { vw, vh } = viewport();
  const hole = rect ? holeBox(rect, vw, vh) : null;
  const place = hole ? captionPlace(hole, vw, vh, capH) : null;
  const last = idx === steps.length - 1;
  const next = () => {
    if (!last) { setIdx(idx + 1); return; }
    outcome.current = { action: 'done' };
    goBack();
  };
  const more = () => { outcome.current = { action: 'done', next: 'more' }; goBack(); };

  // В body: раздел «Сегодня» въезжает с transform, и fixed внутри него считался бы от раздела.
  return createPortal(
    <div {...dialogA11y} className="ft-root" aria-labelledby={titleId} aria-describedby={textId} data-step={step.id}>
      {hole && <div className="ft-hole" aria-hidden="true" style={hole} />}
      <div ref={capRef} className={`ft-cap${place ? ` ft-cap--${place.side}` : ''}`}
        style={place ? { top: place.top, left: place.left, width: place.width } : { opacity: 0 }}>
        <div className="ds-eyebrow ft-count">Шаг {idx + 1} из {steps.length}</div>
        <h2 id={titleId} className="ft-title">{step.title}</h2>
        <p id={textId} className="ft-text" aria-live="polite">{glue(step.text)}</p>
        <div className="ft-actions">
          <button type="button" className="ds-btn ft-btn" onClick={next}>{last ? 'Начать' : 'Дальше'}</button>
          {last
            ? <button type="button" className="ds-btn ds-btn--secondary ft-btn" onClick={more}>Подробнее</button>
            : <button type="button" className="ds-btn ds-btn--secondary ft-btn" onClick={skip}>Пропустить</button>}
        </div>
      </div>
    </div>,
    document.body,
  );
}
