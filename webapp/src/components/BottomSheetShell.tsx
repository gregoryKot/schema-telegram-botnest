// Оболочка «лист снизу» (бэкдроп + карточка + полоска-хват) — единственная
// копия для webapp (правило «одна механика — один компонент»). Вид задают
// классы .sheet-modal* из index.css: на телефоне лист снизу, на десктопе —
// окно по центру (ровно как InfoModal настроек). Раньше стили были инлайном
// и на десктопе шторка висела внизу, как мобильная вставка в editorial-сайте.
// goBack — уже посчитанный вызывающим через useHistorySheet (не считаем
// здесь: у каждого владельца свой единственный вызов хука истории).
import { useState, type ReactNode } from 'react';
import { useDialogA11y } from '../../../shared/src/utils/dialogA11y';
import { useSheetViewportVars } from '../hooks/useVisualViewportHeight';
import '../styles/sheet-tasks.css'; // заголовок и кнопки листа — те же .sk-dialog-*, что у окна

interface Props {
  goBack: () => void;
  zIndex: number;
  label: string; // подпись окна для скринридера
  children: ReactNode;
}

export function BottomSheetShell({
  goBack,
  zIndex,
  label,
  children,
}: Props) {
  const dialogA11y = useDialogA11y();
  const viewport = useSheetViewportVars(); // лист стоит над клавиатурой
  const [still] = useState(() => !!document.querySelector('.sheet-modal, .sk-dialog-backdrop')); // лист сменяет лист: подложка не проявляется заново
  return (
    <div
      role="presentation"
      className={still ? 'sheet-modal sheet-modal--still' : 'sheet-modal'}
      style={{ ...viewport, zIndex }}
      onClick={goBack}
    >
      {/* onClick — не интерактив, а stopPropagation: клик внутри окна не
          должен дойти до бэкдропа. role="dialog" не входит в список
          «интерактивных» ролей jsx-a11y — ложное срабатывание. */}
      {/* eslint-disable-next-line jsx-a11y/no-static-element-interactions, jsx-a11y/click-events-have-key-events */}
      <div
        {...dialogA11y}
        aria-label={label}
        className="sheet-modal-box"
        onClick={(e) => e.stopPropagation()}
      >
        {children}
      </div>
    </div>
  );
}
