// Полный лист: поток или чтение поверх экрана. История, фокус и шапка — здесь; вид — full-sheet.css.
import type { ReactNode } from 'react';
import { useHistorySheet } from '../hooks/useHistorySheet';
import { useQuietFocus } from '../hooks/useQuietFocus';
import { useDialogA11y } from '../../../shared/src/utils/dialogA11y';
import { SheetHead } from './SheetHead';
import '../styles/full-sheet.css';

type GoBack = ReturnType<typeof useHistorySheet>;

interface Props {
  /** Имя листа для диктора. */
  label: string;
  /** Имя в шапке; без него заголовок рисует содержимое. */
  title?: string;
  onClose: () => void;
  toolbar?: ReactNode;
  className?: string;
  zIndex?: number;
  /** Функция — когда содержимое само закрывает лист: только через goBack. */
  children: ReactNode | ((goBack: GoBack) => ReactNode);
}

export function FullSheet({ label, title, onClose, toolbar, className, zIndex, children }: Props) {
  const goBack = useHistorySheet(onClose);
  const dialogA11y = useDialogA11y();
  const quietFocus = useQuietFocus();
  return (
    <div {...dialogA11y} {...quietFocus} aria-label={label} className={className ? `u-sheet full-sheet ${className}` : 'u-sheet full-sheet'} style={zIndex ? { zIndex } : undefined}>
      <SheetHead kind="page" title={title} onBack={() => goBack()} toolbar={toolbar} />
      <div className="full-sheet-body"><div className="full-sheet-col">{typeof children === 'function' ? children(goBack) : children}</div></div>
    </div>
  );
}
