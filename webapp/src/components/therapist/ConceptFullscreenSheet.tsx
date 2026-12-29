import { useEffect, type MutableRefObject, type ReactNode } from 'react';
import { useHistorySheet } from '../../hooks/useHistorySheet';
import { isPhoneLayout } from '../../utils/phoneLayout';
import { SheetHead } from '../SheetHead';
import { SheetBackContext } from './sheetBackContext';
import '../../styles/concept-panel.css';
import { FocusTrap } from '../FocusTrap';

interface Props {
  /** Заголовок листа; он же имя диалога для ридера. */
  title: string;
  /** Кнопка закрытия: «Закрыть» у листа «Схема случая» и экрана «Главное». */
  closeLabel: string;
  onClose: () => void;
  /** Сюда лист кладёт свой goBack, пока открыт: им закрываются и действия вне листа (перенос на холст, «журнал →»). */
  backRef?: MutableRefObject<SheetBack | null>;
  /** Панель действий в шапке (скачать картинкой, открыть на холсте). */
  toolbar?: ReactNode;
  /** Колонка чтения (листы подсказок): шапка и содержимое одной ширины по центру — на компьютере не разъезжаются. */
  column?: number;
  /** Подпись в шапке вместо заголовка: заголовок рисует само содержимое (герой листа подсказок). */
  label?: string;
  /** Панель справа на компьютере (листы подсказок, concept-panel.css): с 1024px ~600px во всю высоту, уже — весь экран. */
  panel?: boolean;
  /** Окно поверх экрана (схема случая): на компьютере ~920×640 по центру, на телефоне нижний лист 88%; закрытие — ✕. */
  floating?: boolean;
  /** Полноэкранный лист кабинета: «Назад» и заголовок в одну строку вместо кнопки закрытия. */
  page?: boolean;
  children: ReactNode;
}

/** goBack листа (useHistorySheet): закрыть лист и всё, что над ним; `then` — когда запись снята; `whole` — и все листы под ним. */
export type SheetBack = (then?: () => void, opts?: { whole?: boolean }) => void;

/** Слой листов концептуализации; «Новое задание» из подсказок встаёт на него же, позже в DOM. */
export const CONCEPT_SHEET_Z = 250;

/**
 * Лист концептуализации: схема случая (окном, «На весь экран» — на всю ширину), экран «Главное», листы подсказок (`panel`)
 * и схема у клиента (MyConceptSheet). Закрывается кнопкой, затемнением, Escape или «Назад» браузера (useHistorySheet);
 * правки идут теми же обработчиками, что поля вкладки под листом.
 */
export function ConceptFullscreenSheet({ title, closeLabel, onClose, backRef, toolbar, column, label, panel, floating, page, children }: Props) {
  const goBack = useHistorySheet(onClose);
  useEffect(() => {
    if (!backRef) return;
    backRef.current = goBack;
    return () => { backRef.current = null; };
  });

  // Панель на телефоне — полный экран: та же шапка, а имя с подписью рисует содержимое.
  const full = page || (panel && isPhoneLayout());

  const content = (
    <>
      <SheetHead {...{ closeLabel, toolbar, column, label }} title={full && label ? undefined : title} kind={full ? 'page' : floating ? 'sheet' : 'panel'} onBack={goBack} />
      <div className={column ? 'cfs-body cfs-body--col' : 'cfs-body'} style={{ flex: 1, minHeight: 0, overflow: 'auto', overscrollBehavior: 'contain' }}>
        <SheetBackContext.Provider value={goBack}>{children}</SheetBackContext.Provider>
      </div>
    </>
  );

  if (panel || floating) {
    return (
      <FocusTrap><div className={`cfs-layer${floating ? ' cfs-layer--window' : ''}`} style={{ zIndex: CONCEPT_SHEET_Z }}>
        <div role="presentation" className="cfs-scrim" onClick={goBack} />
        <div role="dialog" aria-modal="true" aria-label={title} className={floating ? 'cfs-window' : 'cfs-panel'}>{content}</div>
      </div></FocusTrap>
    );
  }
  return (
    <FocusTrap><div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      style={{ position: 'fixed', inset: 0, zIndex: CONCEPT_SHEET_Z, background: 'var(--bg)', display: 'flex', flexDirection: 'column', paddingTop: 'var(--safe-top)' }}
    >
      {content}
    </div></FocusTrap>
  );
}
