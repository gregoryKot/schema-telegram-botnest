import { createContext, useContext, useMemo } from 'react';
import { useTr } from '../../utils/addressForm';
import { hueStyle } from '../../lib/tone';
import { ENTITY_LOOK } from '../../../../shared/src/theme/entityLook';
import { Strokes } from '../../components/art/PaperArt';
import type { ArtProps } from '../../components/art/paper';
import { SignScene } from '../../components/art/SceneParts';
import type { TrackerSummary } from './todayFeedModel';
import { dayStrokeValues } from '../../../../shared/src/needs/dayStrokes';
import { glue } from '../../../../shared/src/utils/typo';
import { trackerCta } from './trackerCta';

// Полоски дня — знак трекера с данными (Strokes values). SignScene ждёт компонент, а оценки меняются:
// компонент один, оценки — из контекста, иначе новый на каждый рендер перемонтировал бы рисунок.
const DayValues = createContext<readonly (number | null)[]>([]);
function DayStrokes({ size }: ArtProps) {
  return <Strokes size={size} values={useContext(DayValues)} />;
}

interface Props {
  ratings: Record<string, number>;
  tracker: TrackerSummary;
  meta: string;
  onClick: () => void;
  compact?: boolean; // строка со стрелкой: залитая кнопка экрана — у задания терапевта
  firstEver?: boolean | null; // отметок ещё не было; null — пока неизвестно
}

/** Блок трекера на «Сегодня» — вся кнопка; «кнопка» внутри — span (вложенная button невалидна).
 *  Компьютер — лист соломы с полосками дня крупно (client-today.css). */
export function TrackerBlock({ ratings, tracker, meta, onClick, compact, firstEver = false }: Props) {
  const tr = useTr();
  const values = useMemo(() => dayStrokeValues(ratings), [ratings]);
  const done = tracker.total > 0 && tracker.filled >= tracker.total;
  const idle = tracker.filled === 0;
  const text = !idle ? 'Пять потребностей, отметка для себя.'
    : firstEver ? 'Пять потребностей. За 3–5 дней станет видно, какой не хватает.'
    : 'Пять потребностей. Отметка на сегодня, одна минута.';
  return (
    <button type="button" className="pp-block pp-block--btn ct-main" style={hueStyle(ENTITY_LOOK.tracker.hue)} onClick={onClick} data-tour="tracker">
      <span className="pp-hero">
        <span className="pp-hero-body">
          {!compact && <span className="ds-label">Трекер</span>}
          <span className="pp-hero-title">{glue(tr('Как ты сегодня?', 'Как вы сегодня?'))}</span>
          {!compact && <span className={'pp-hero-text' + (idle && firstEver === null ? ' is-pending' : '')}>{glue(text)}</span>}
          {meta && <span className="pp-meta">{meta}</span>}
        </span>
        <DayValues.Provider value={values}>
          <SignScene Art={DayStrokes} className="ct-strokes" />
        </DayValues.Provider>
        {compact && <span className="pp-arrow" aria-hidden="true">→</span>}
      </span>
      {!compact && <span className={`ds-btn ds-btn--lg pp-cta${done ? ' ds-btn--secondary' : ''}`}>{trackerCta(tracker)}{idle ? '' : ' →'}</span>}
    </button>
  );
}
