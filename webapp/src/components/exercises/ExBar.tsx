import type { ReactNode } from 'react';
import { GlyphArrowLeft } from './ExGlyphs';
import { TaskName } from '../taskRun/TaskName';

// Верхний бар упражнения — один на ExScreen, его силуэт и «Мне плохо» (FlashcardFrame). sticky — для
// прокручиваемого .ex2-screen (отступ под статус-бар, safeTop.test.ts); у флешкарт его даёт грид.

export function ExBar({ onBack, label, sticky = false }: { onBack: () => void; label: ReactNode; sticky?: boolean }) {
  return (
    <div className={sticky ? 'ds-sheet-head ex2-top' : 'ds-sheet-head'}>
      <button type="button" className="ds-back" onClick={onBack}><GlyphArrowLeft />{label}</button>
      <TaskName />
    </div>
  );
}
