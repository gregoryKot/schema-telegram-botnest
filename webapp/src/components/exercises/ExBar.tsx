import type { ReactNode } from 'react';
import { GlyphArrowLeft } from './ExGlyphs';
import { TaskName } from '../taskRun/TaskName';
import { SheetButton } from '../../worksheets/SheetButton';
import type { SheetOption } from '../../worksheets/taskSheets';
import type { SheetPlace } from '../../../../shared/src/share/sheetAnalytics';

/** Печатный лист экрана: пустой бланк на шагах, с ответами — на итоге. */
export interface ExSheets { sheets?: SheetOption[]; sheetPlace?: SheetPlace }

// Верхний бар упражнения — один на ExScreen, его силуэт и «Мне плохо» (FlashcardFrame). sticky — для
// прокручиваемого .ex2-screen (отступ под статус-бар, safeTop.test.ts); у флешкарт его даёт грид.

export function ExBar({ onBack, label, sticky = false, sheets = [], sheetPlace = 'exercise' }: { onBack: () => void; label: ReactNode; sticky?: boolean } & ExSheets) {
  return (
    <div className={sticky ? 'ds-sheet-head ex2-top' : 'ds-sheet-head'}>
      <button type="button" className="ds-back" onClick={onBack}><GlyphArrowLeft />{label}</button>
      <SheetButton sheets={sheets} place={sheetPlace} />
      <TaskName />
    </div>
  );
}
