import { createContext, useEffect, type MutableRefObject, type ReactNode } from 'react';
import { useHistorySheet } from '../../hooks/useHistorySheet';
import { MMIcon } from '../modeMapIcons';
import '../../styles/concept-panel.css';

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
  /** Полоса под шапкой: подсказка и выбор блоков у «Главного». */
  sub?: ReactNode;
  /** Колонка чтения (листы подсказок): шапка и содержимое одной ширины по центру — на компьютере не разъезжаются. */
  column?: number;
  /** Подпись в шапке вместо заголовка: заголовок рисует само содержимое (герой листа подсказок). */
  label?: string;
  /** Панель справа на компьютере (листы подсказок, concept-panel.css): с 1024px ~600px во всю высоту, уже — весь экран. */
  panel?: boolean;
  /** Окно поверх экрана (схема случая): на компьютере ~920×640 по центру, на телефоне нижний лист 88%; закрытие — ✕. */
  floating?: boolean;
  children: ReactNode;
}

/** goBack листа (useHistorySheet): закрыть лист и всё, что над ним; `then` — когда запись снята; `whole` — и все листы под ним. */
export type SheetBack = (then?: () => void, opts?: { whole?: boolean }) => void;

/** goBack ближайшего листа для содержимого: уход на другой экран сначала снимает записи листов (`{ whole: true }`). */
export const SheetBackContext = createContext<SheetBack | null>(null);

/** Слой листов концептуализации; «Новое задание» из подсказок встаёт на него же, позже в DOM. */
export const CONCEPT_SHEET_Z = 250;

/**
 * Лист концептуализации: схема случая (окном, «На весь экран» — на всю ширину), экран «Главное», листы подсказок (`panel`)
 * и схема у клиента (MyConceptSheet). Закрывается кнопкой, затемнением, Escape или «Назад» браузера (useHistorySheet);
 * правки идут теми же обработчиками, что поля вкладки под листом.
 */
export function ConceptFullscreenSheet({ title, closeLabel, onClose, backRef, toolbar, sub, column, label, panel, floating, children }: Props) {
  const goBack = useHistorySheet(onClose);
  useEffect(() => {
    if (!backRef) return;
    backRef.current = goBack;
    return () => { backRef.current = null; };
  });

  // Вид шапки — concept-panel.css; на телефоне закрытие в строке с заголовком, панель действий — строкой под ними.
  const content = (
    <>
      <div className={`cfs-head${panel ? '' : ' cfs-head--full'}${sub || column ? '' : ' cfs-head--line'}`}>
        <div className="cfs-head-row" style={column ? { maxWidth: column, margin: '0 auto' } : undefined}>
          {label
            ? <div className="ds-label cfs-title">{label}</div>
            : <h2 className={`${floating ? 'ds-label' : 'ds-h2'} cfs-title`}>{title}</h2>}
          {toolbar}
          {floating
            ? <button type="button" className="ds-btn ds-btn--icon cfs-x" aria-label={closeLabel} onClick={goBack}><MMIcon name="close" size={18} /></button>
            : <button type="button" className="ds-btn ds-btn--secondary cfs-close" onClick={goBack}>{closeLabel}</button>}
        </div>
      </div>
      {sub}
      <div className="cfs-body" style={{
        flex: 1, minHeight: 0, overflow: 'auto', overscrollBehavior: 'contain', padding: panel || floating ? undefined : 'var(--space-20)',
        // колонка по центру и с полосой прокрутки стоит там же, где шапка без неё
        ...(column && { scrollbarGutter: 'stable both-edges' }),
      }}>
        <SheetBackContext.Provider value={goBack}>{children}</SheetBackContext.Provider>
      </div>
    </>
  );

  if (panel || floating) {
    return (
      <div className={`cfs-layer${floating ? ' cfs-layer--window' : ''}`} style={{ zIndex: CONCEPT_SHEET_Z }}>
        <div role="presentation" className="cfs-scrim" onClick={goBack} />
        <div role="dialog" aria-modal="true" aria-label={title} className={floating ? 'cfs-window' : 'cfs-panel'}>{content}</div>
      </div>
    );
  }
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      style={{ position: 'fixed', inset: 0, zIndex: CONCEPT_SHEET_Z, background: 'var(--bg)', display: 'flex', flexDirection: 'column', paddingTop: 'var(--safe-top)' }}
    >
      {content}
    </div>
  );
}
