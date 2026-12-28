import type { ReactNode } from 'react';
import { BottomSheetShell } from '../../components/BottomSheetShell';
import { useHistorySheet } from '../../hooks/useHistorySheet';
import { CrisisBlock } from './CrisisBlock';
import '../../styles/practice-selfhelp.css';

/** Контакты помощи листом: телефоны доверия одним нажатием (правило №7). Лист — та же бережная
 *  бумага «Помощь рядом», что на «Практике». overSheet — поверх «Важного о самопомощи»: на телефоне не
 *  ниже родителя, чтобы его край не торчал над шторкой; отдельный лист — по содержимому (crisis.css). */
export function CrisisContactsSheet({ onClose, zIndex = 320, overSheet = false, extra }: {
  onClose: () => void; zIndex?: number; overSheet?: boolean;
  /** Что добавить над «Закрыть»; `goBack(then)` закрывает лист и открывает соседний. */
  extra?: (goBack: (then?: () => void) => void) => ReactNode;
}) {
  const goBack = useHistorySheet(onClose);
  return (
    <BottomSheetShell goBack={goBack} zIndex={zIndex} label="Помощь рядом">
      <div className={overSheet ? 'cr-sheet cr-sheet--fill light-lock' : 'cr-sheet light-lock'}>
        <CrisisBlock onSheet />
        {extra?.(goBack)}
        <button type="button" className="ds-btn ds-btn--secondary sh-close" onClick={goBack}>
          Закрыть
        </button>
      </div>
    </BottomSheetShell>
  );
}
