import type { ReactNode } from 'react';
import { SheetHead } from '../SheetHead';
import { TaskName } from '../taskRun/TaskName';
import { SheetButton } from '../../worksheets/SheetButton';
import type { SheetOption } from '../../worksheets/taskSheets';
import type { SheetPlace } from '../../../../shared/src/share/sheetAnalytics';

/** Печатный лист экрана: пустой бланк на шагах, с ответами — на итоге. */
export interface ExSheets { sheets?: SheetOption[]; sheetPlace?: SheetPlace }

// Верхний бар упражнения — один на ExScreen, его силуэт и «Мне плохо» (FlashcardFrame). sticky — для
// прокручиваемого .ex2-screen (отступ под статус-бар, safeTop.test.ts); у флешкарт его даёт грид.

export function ExBar({ onBack, label, sticky = false, sheets = [], sheetPlace = 'exercise' }: { onBack: () => void; label: ReactNode; sticky?: boolean } & ExSheets) {
  const head = <SheetHead kind="page" onBack={onBack} backLabel={label} toolbar={<><SheetButton sheets={sheets} place={sheetPlace} /><TaskName /></>} />;
  return sticky ? <div className="ex2-top">{head}</div> : head;
}
