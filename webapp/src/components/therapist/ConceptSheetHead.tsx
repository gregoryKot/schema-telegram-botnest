// Шапка листа концептуализации; вид — concept-panel.css. На телефоне закрытие в строке с заголовком, действия — строкой под ними.
import type { ReactNode } from 'react';
import { GlyphArrowLeft } from '../exercises/ExGlyphs';
import { MMIcon } from '../modeMapIcons';

interface Props {
  title: string;
  closeLabel: string;
  onBack: () => void;
  toolbar?: ReactNode;
  sub?: ReactNode;
  column?: number;
  label?: string;
  panel?: boolean;
  floating?: boolean;
  page?: boolean;
}

export function ConceptSheetHead({ title, closeLabel, onBack, toolbar, sub, column, label, panel, floating, page }: Props) {
  const rowStyle = column ? { maxWidth: column, margin: '0 auto' } : undefined;
  if (page) {
    return (
      <div className="cfs-head cfs-head--full cfs-head--page">
        <div className="cfs-head-row" style={rowStyle}>
          <button type="button" className="ds-back cfs-back" onClick={onBack}><GlyphArrowLeft /> Назад</button>
          <h2 className="cfs-title">{title}</h2>
          {toolbar}
        </div>
      </div>
    );
  }
  return (
    <div className={`cfs-head${panel ? '' : ' cfs-head--full'}${sub || column ? '' : ' cfs-head--line'}`}>
      <div className="cfs-head-row" style={rowStyle}>
        {label
          ? <div className="ds-label cfs-title">{label}</div>
          : <h2 className={`${floating ? 'ds-label' : 'ds-h2'} cfs-title`}>{title}</h2>}
        {toolbar}
        {floating
          ? <button type="button" className="ds-btn ds-btn--icon cfs-x" aria-label={closeLabel} onClick={onBack}><MMIcon name="close" size={18} /></button>
          : <button type="button" className="ds-btn ds-btn--secondary cfs-close" onClick={onBack}>{closeLabel}</button>}
      </div>
    </div>
  );
}
