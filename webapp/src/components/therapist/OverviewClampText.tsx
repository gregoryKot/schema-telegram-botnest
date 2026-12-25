import { useState } from 'react';
import { isLongNote } from './overviewWorkModel';

/** Текст «Обзора»: длиннее `lines` строк — зажат, с «Показать целиком». */
export function OverviewClampText({ text, lines, className = '' }: { text: string; lines: number; className?: string }) {
  const [open, setOpen] = useState(false);
  const clamped = !open && isLongNote(text, lines);
  return (
    <>
      <p className={`ov-note ${className}${clamped ? ' is-clamped' : ''}`.replace(/\s+/g, ' ').trim()} style={clamped ? { WebkitLineClamp: lines } : undefined}>{text}</p>
      {clamped && <button type="button" className="ds-link tcp-more" onClick={() => setOpen(true)}>Показать целиком</button>}
    </>
  );
}
