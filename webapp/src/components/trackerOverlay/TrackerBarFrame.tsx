import type { ReactNode } from 'react';
import { GlyphArrowLeft } from '../exercises/ExGlyphs';

/**
 * Каркас верхней полосы трекера: «Закрыть», отрезки прогресса, слот справа — общий у вопроса
 * (TrackerTopbar) и силуэта (QuestionSkeleton). С `label` отрезки — группа кнопок, без — декор.
 */
export function TrackerBarFrame({ onClose, label, children, end }: {
  onClose: () => void;
  label?: string;
  children: ReactNode;
  end?: ReactNode;
}) {
  const dots = label ? { role: 'group', 'aria-label': label } : { 'aria-hidden': true };
  return (
    <div className="tq-bar">
      <button type="button" className="ds-back tq-bar-btn" onClick={onClose}><GlyphArrowLeft /> Закрыть</button>
      <div className="tq-dots" {...dots}>{children}</div>
      {end ?? <span />}
    </div>
  );
}
