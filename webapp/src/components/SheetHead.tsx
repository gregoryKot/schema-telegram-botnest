// Одна шапка всего, что открыто поверх экрана (кабинет и клиент); вид — sheet-head.css.
import type { ReactNode } from 'react';
import { GlyphArrowLeft } from './exercises/ExGlyphs';
import { MMIcon } from './modeMapIcons';
import '../styles/sheet-head.css';

interface Props {
  /** page — полный экран («← Назад», под ней имя); sheet — нижний лист и окно (заголовок и «✕»); panel — панель справа. */
  kind: 'page' | 'sheet' | 'panel';
  /** Без имени — только полоса 56: заголовок рисует содержимое. */
  title?: string;
  onBack: () => void;
  closeLabel?: string;
  /** Своё слово у стрелки, когда «Назад» путается с кнопкой шага («Закрыть») или нужно назвать место. */
  backLabel?: ReactNode;
  toolbar?: ReactNode;
  /** Колонка содержимого: шапка стоит по её левому краю. */
  column?: number;
  /** Подпись вместо заголовка у листа и панели. */
  label?: string;
}

export function SheetHead({ kind, title, onBack, closeLabel = 'Закрыть', backLabel = 'Назад', toolbar, column, label }: Props) {
  return (
    <div className={`cfs-head cfs-head--${kind}`}>
      <div className="cfs-head-row" style={column ? { maxWidth: column, margin: '0 auto' } : undefined}>
        {kind === 'page' && <button type="button" className="ds-back cfs-back" onClick={onBack}><GlyphArrowLeft /> {backLabel}</button>}
        {label && kind !== 'page' ? <div className="ds-label cfs-title">{label}</div> : title && <h2 className="cfs-title">{title}</h2>}
        {toolbar}
        {kind === 'sheet' && <button type="button" className="ds-btn ds-btn--icon cfs-x" aria-label={closeLabel} onClick={onBack}><MMIcon name="close" size={18} /></button>}
        {kind === 'panel' && <button type="button" className="ds-btn ds-btn--secondary cfs-close" onClick={onBack}>{closeLabel}</button>}
      </div>
    </div>
  );
}
